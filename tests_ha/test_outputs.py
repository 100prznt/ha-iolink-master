"""Released outputs of an IO-Link device become switches, everything else stays locked."""

from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.iolink_master.const import DOMAIN, port_path

IDENTITY = {"model": "AL1350", "serial": "000123", "firmware": "1.0", "ports": 4}


async def test_release_switch_and_withdraw(hass, hass_ws_client):
    device = {"status": 2, "pdin": "0000", "vendorid": 310, "deviceid": 1832, "pdout": "0000"}
    writes = []

    async def multi(self, paths):
        values = {port_path(1, name): value for name, value in device.items()}
        values["/iolinkmaster/port[1]/mode"] = 3
        return {path: {"code": 200, "data": values[path]} for path in paths if path in values}

    async def write(self, port, raw):
        writes.append(raw)
        device["pdout"] = raw

    path = "custom_components.iolink_master.api.IfmClient."
    hass.config.components.update({"frontend", "panel_custom", "network"})
    entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id="000123",
        title="Heizung",
        data={"url": "http://192.168.1.5"},
        options={"ports": {"1": {"profile": "ifm_al5121", "name": "Schrank"}}},
    )
    entry.add_to_hass(hass)

    def switches():
        entities = er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)
        return {e.unique_id.rsplit("_", 1)[-1]: e.entity_id for e in entities if e.domain == "switch"}

    async def turn(service, key):
        await hass.services.async_call("switch", service, {"entity_id": switches()[key]}, blocking=True)
        await hass.async_block_till_done()

    with (
        patch(path + "identify", AsyncMock(return_value=IDENTITY)),
        patch(path + "multi", multi),
        patch(path + "write_process_output", write),
        patch("homeassistant.components.panel_custom.async_register_panel", AsyncMock()),
        patch("homeassistant.components.frontend.add_extra_js_url"),
    ):
        assert await async_setup_component(hass, DOMAIN, {})
        await hass.async_block_till_done()
        assert switches() == {}  # nothing can be switched until it is released
        client = await hass_ws_client(hass)

        async def command(command_type, **data):
            await client.send_json_auto_id({"type": f"{DOMAIN}/{command_type}", "entry_id": entry.entry_id, "port": 1, **data})
            answer = await client.receive_json()
            await hass.async_block_till_done()
            return answer

        assert not (await command("set_outputs", outputs=["mp99"]))["success"]
        assert (await command("set_outputs", outputs=["mp3", "mp8"]))["success"]
        assert set(switches()) == {"mp3", "mp8"}
        assert writes == []  # releasing alone switches nothing

        await turn("turn_on", "mp3")
        await turn("turn_on", "mp8")
        assert writes == ["0008", "0108"]
        assert hass.states.get(switches()["mp3"]).state == "on"
        await client.send_json_auto_id({"type": f"{DOMAIN}/sensors"})
        (module,) = (await client.receive_json())["result"]["sensors"]
        assert [(o["key"], o["value"], o["entity_id"]) for o in module["outputs"]] == [
            (key, True, switches()[key]) for key in ("mp3", "mp8")
        ]

        assert (await command("set_outputs", outputs=["mp8"]))["success"]
        assert writes[-1] == "0100" and set(switches()) == {"mp8"}

        device["deviceid"] = 602  # swapped since the last poll
        with pytest.raises(HomeAssistantError):
            await turn("turn_off", "mp8")
        assert writes[-1] == "0100"
        device["deviceid"] = 1832
        await hass.data[DOMAIN]["coordinators"][entry.entry_id].async_refresh()

        # Renaming keeps the release, another profile drops it and switches the outputs off first.
        assert (await command("assign", profile="ifm_al5121", name="Neu"))["success"]
        assert set(switches()) == {"mp8"} and writes[-1] == "0100"
        assert (await command("assign", profile="unknown"))["success"]
        assert writes[-1] == "0000" and switches() == {}
        assert entry.options["ports"]["1"]["outputs"] == []
