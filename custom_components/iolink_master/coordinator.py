"""Polling, isolated port failures and diagnostics."""

import asyncio
import logging
import time
from collections import deque
from datetime import timedelta

from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util

from .api import IfmError, data_value
from .const import (
    DEFAULT_INTERVAL,
    DEFAULT_LAN_PORTS,
    DOMAIN,
    MASTER_DIAGNOSTIC_PATHS,
    PORT_PROPERTIES,
    VALIDATION_PROPERTIES,
    port_path,
)
from .decoder import decode, decode_outputs
from .outputs import enabled_outputs

_LOGGER = logging.getLogger(__name__)
# Everything the LEDs are derived from, see frontend/leds.js.
OVERVIEW_PORT_KEYS = ("port", "mode", "pin2", "pin4", "pdout", "connected", "config_error", "profile")


class IfmCoordinator(DataUpdateCoordinator):
    def __init__(self, hass, entry, client, identity, library):
        super().__init__(
            hass,
            _LOGGER,
            name=f"ifm {identity['serial']}",
            config_entry=entry,
            update_interval=timedelta(seconds=entry.options.get("interval", DEFAULT_INTERVAL)),
        )
        self.entry, self.client, self.identity, self.library = entry, client, identity, library
        self.device_id = None  # registry id of the master, set once its device exists
        self.metadata = {}
        self.metadata_at = None
        self.condition_values = {}
        self.master_diagnostics = {}
        self.indicators = {}
        self.output_locks = {}
        self.samples = {str(port): deque(maxlen=30) for port in range(1, identity["ports"] + 1)}

    def output_lock(self, port):
        """Serializes changes to the outputs of one port, which all share a single telegram."""
        return self.output_locks.setdefault(int(port), asyncio.Lock())

    async def _async_update_data(self):
        # time.monotonic()'s absolute value is arbitrary (e.g. time since boot on Linux), so it can
        # already be under 60 on a freshly booted host; metadata_at must start at None, not 0.
        refresh_metadata = self.metadata_at is None or time.monotonic() - self.metadata_at >= 60
        paths = list(MASTER_DIAGNOSTIC_PATHS)
        for port in range(1, self.identity["ports"] + 1):
            paths.extend(port_path(port, name) for name in ("pdin", "status"))
            paths.append(f"/iolinkmaster/port[{port}]/pin2in")
            # Gated on the device's own last-known mode too, not just the saved assignment: right
            # after a mode switch (or if a port was put into DO some other way) the assignment can
            # briefly lag the device, and skipping the read then would leave pdout stuck at None.
            saved = self.entry.options.get("ports", {}).get(str(port), {})
            assignment_mode = saved.get("mode")
            has_outputs = bool(self.library.all.get(saved.get("profile"), {}).get("outputs"))
            known_mode = self.metadata.get(str(port), {}).get("mode")
            if 2 in (assignment_mode, known_mode) or has_outputs or refresh_metadata:
                paths.append(port_path(port, "pdout"))
            if refresh_metadata:
                paths.extend(port_path(port, name) for name in PORT_PROPERTIES if name != "status")
                paths.append(f"/iolinkmaster/port[{port}]/mode")
        try:
            response = await self.client.multi(paths)
        except IfmError as err:
            raise UpdateFailed(str(err)) from err
        self.master_diagnostics = self._diagnostics_from(response)
        if refresh_metadata:
            await self._refresh_indicators()
        now = dt_util.utcnow().isoformat()
        result = {}
        for port in range(1, self.identity["ports"] + 1):
            key = str(port)
            identity = self.metadata.setdefault(key, {})
            if refresh_metadata:
                identity.update(
                    {name: data_value(response, port_path(port, name)) for name in PORT_PROPERTIES if name != "status"}
                )
                identity["mode"] = data_value(response, f"/iolinkmaster/port[{port}]/mode")
            status = data_value(response, port_path(port, "status"))
            identity["status"] = status
            raw = data_value(response, port_path(port, "pdin"))
            assignment = self.entry.options.get("ports", {}).get(key, {})
            profile_id = assignment.get("profile", "unknown")
            profile = self.library.all.get(profile_id)
            values, error = {}, None
            connected = status == 2 and isinstance(raw, str) and bool(raw)
            if profile and connected:
                try:
                    matches = profile.get("match", [])
                    if matches and all(
                        identity.get("vendorid") != match["vendorid"] or identity.get("deviceid") != match["deviceid"]
                        for match in matches
                    ):
                        raise ValueError("Gerätekennung passt nicht zum ausgewählten Profil")
                    for condition in profile.get("conditions", []):
                        condition_key = (port, profile_id, condition["index"])
                        if refresh_metadata or condition_key not in self.condition_values:
                            value = await self.client.request(
                                port_path(port, "iolreadacyclic"), {"index": condition["index"], "subindex": 0}
                            )
                            self.condition_values[condition_key] = int(value["value"], 16)
                        if self.condition_values[condition_key] != condition["value"]:
                            raise ValueError(
                                f"Gerätemodus/Einheit passt nicht: Index {condition['index']} erwartet {condition['value']}"
                            )
                    values = decode(profile, raw)
                except (ValueError, IfmError, KeyError, TypeError) as err:
                    error = str(err)
                    for condition in profile.get("conditions", []):
                        self.condition_values.pop((port, profile_id, condition["index"]), None)
            elif profile_id != "unknown" and not profile:
                error = "Zugewiesenes Profil fehlt"
            pdout = data_value(response, port_path(port, "pdout"))
            has_outputs = bool(profile and profile.get("outputs")) and identity.get("mode") == 3
            item = {
                "port": port,
                "identity": dict(identity),
                "raw": raw,
                "pin2": data_value(response, f"/iolinkmaster/port[{port}]/pin2in"),
                "mode": identity.get("mode"),
                "pdout": pdout if has_outputs or 2 in (assignment.get("mode"), identity.get("mode")) else None,
                "outputs": decode_outputs(profile, pdout) if has_outputs else {},
                "pin4": (
                    (raw not in (None, "00")) if 1 in (assignment.get("mode"), identity.get("mode")) else None
                ),
                "connected": connected,
                "config_error": self._config_error(port, identity),
                "profile": profile_id,
                "assignment": assignment,
                "values": values,
                "error": error,
                "suggested": self.library.suggest(identity),
                "updated": now,
            }
            result[key] = item
            self.samples[key].append(
                {
                    "time": now,
                    "pdin": raw,
                    "status": status,
                    "pdin_code": response.get(port_path(port, "pdin"), {}).get("code"),
                    **(
                        {"pdout": pdout, "pdout_code": response.get(port_path(port, "pdout"), {}).get("code")}
                        if has_outputs
                        else {}
                    ),
                }
            )
        if refresh_metadata:
            self.metadata_at = time.monotonic()
        return result

    async def _refresh_indicators(self):
        """Settings only needed to draw the LEDs; read separately so a failure never affects the readings."""
        paths = ["/iotsetup/smobip", "/iotsetup/smobinterval"]
        for port in range(1, self.identity["ports"] + 1):
            paths.extend(f"/iolinkmaster/port[{port}]/{name}" for name in VALIDATION_PROPERTIES)
        try:
            response = await self.client.multi(paths)
        except IfmError as err:
            _LOGGER.debug("LED settings not available: %s", err)
            return
        self.indicators = {path: data_value(response, path) for path in paths}

    def _cloud_enabled(self):
        """The IoT LED: transfer to LR AGENT or LR SMARTOBSERVER is set up (factory setting: none)."""
        address, interval = (self.indicators.get(f"/iotsetup/{name}") for name in ("smobip", "smobinterval"))
        return (
            address not in (None, "", "0.0.0.0", "255.255.255.255") and isinstance(interval, (int, float)) and interval > 0
        )

    def _config_error(self, port, identity):
        """The attached device is not the one the port was set to accept (validation modes 3 and 4)."""
        mode, vendor, device = (
            self.indicators.get(f"/iolinkmaster/port[{port}]/{name}") for name in VALIDATION_PROPERTIES
        )
        if mode not in (3, 4) or identity.get("mode") != 3 or identity.get("status") == 2 or not identity.get("vendorid"):
            return False
        return (identity["vendorid"], identity.get("deviceid")) != (vendor, device)

    @staticmethod
    def _diagnostics_from(response):
        """Master-level health values; ifm reports no direct power register, so it is derived from U x I."""
        temperature = data_value(response, "/processdatamaster/temperature")
        voltage_mv = data_value(response, "/processdatamaster/voltage")
        current_ma = data_value(response, "/processdatamaster/current")
        status = data_value(response, "/processdatamaster/supervisionstatus")
        voltage = voltage_mv / 1000 if isinstance(voltage_mv, (int, float)) else None
        current = current_ma / 1000 if isinstance(current_ma, (int, float)) else None
        power = voltage * current if voltage is not None and current is not None else None
        return {"temperature": temperature, "voltage": voltage, "current": current, "power": power, "status": status}

    def snapshot(self):
        return {
            "entry_id": self.entry.entry_id,
            "name": self.entry.title,
            "url": self.client.url,
            "identity": self.identity,
            "online": self.last_update_success,
            "interval": self.entry.options.get("interval", DEFAULT_INTERVAL),
            "ports": self.data or {},
            "diagnostics": self.master_diagnostics,
            "cloud": self._cloud_enabled(),
            "lan_ports": self.entry.options.get("lan_ports", DEFAULT_LAN_PORTS),
        }

    def overview(self):
        """What the dashboard card shows; unlike the snapshot it is not limited to administrators."""
        snapshot = self.snapshot()
        return {
            **{key: snapshot[key] for key in ("entry_id", "name", "online", "diagnostics", "cloud", "lan_ports")},
            "identity": {key: self.identity.get(key) for key in ("model", "ports", "firmware")},
            "ports": {
                port: {
                    **{key: item[key] for key in OVERVIEW_PORT_KEYS},
                    "identity": {"status": item["identity"].get("status")},
                }
                for port, item in snapshot["ports"].items()
            },
        }

    def sensors(self):
        """Assigned devices with their readings, for the dashboard cards of single sensors."""
        result = []
        for item in (self.data or {}).values():
            profile = self.library.all.get(item["profile"])
            if not profile:
                continue
            released = enabled_outputs(item["assignment"], profile)
            result.append(
                {
                    "entry_id": self.entry.entry_id,
                    "master": self.entry.title,
                    "online": self.last_update_success,
                    **{key: item[key] for key in ("port", "profile", "connected", "error")},
                    "name": item["assignment"].get("name") or f"{self.entry.title} · Port {item['port']}",
                    "model": profile.get("model", ""),
                    "fields": [
                        {
                            **{key: field.get(key) for key in ("key", "name", "type", "unit", "device_class")},
                            "value": item["values"].get(field["key"]),
                        }
                        for field in profile["fields"]
                    ],
                    "outputs": [
                        {"key": output["key"], "name": output["name"], "value": item["outputs"].get(output["key"])}
                        for output in profile.get("outputs", [])
                        if output["key"] in released
                    ],
                }
            )
        return result

    def diagnostic(self, port=None):
        ports = [str(port)] if port is not None else list(self.samples)
        profile_ids = {(self.data or {}).get(key, {}).get("profile") for key in ports}
        profiles = {
            key: {
                field: value
                for field, value in self.library.all[key].items()
                if field not in ("image", "purpose", "description", "notes")
            }
            for key in profile_ids
            if key in self.library.all
        }
        return {
            "schema_version": 1,
            "integration": DOMAIN,
            "generated_at": dt_util.utcnow().isoformat(),
            "master": {
                "model": self.identity["model"],
                "firmware": self.identity.get("firmware"),
                "serial": "REDACTED",
            },
            "ports": {
                key: {
                    "identity": {
                        name: value
                        for name, value in (self.data or {}).get(key, {}).get("identity", {}).items()
                        if name not in ("serial", "applicationspecifictag")
                    },
                    "samples": list(self.samples[key]),
                }
                for key in ports
            },
            "profiles": profiles,
            "instructions": "Erstelle ein JSON-Geräteprofil für iolink_master nach docs/device-profiles.md. Verwende IODD/Herstellerdokumentation für Bytepositionen, Vorzeichen, Einheiten und Skalierungen. Rohdaten allein beweisen keine Einheit. Keine ausführbaren Skripte. Prüfe mindestens zwei Werte gegen Display/Referenz. Profil-ID beginnt mit custom_.",
        }
