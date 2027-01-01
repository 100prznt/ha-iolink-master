"""Switch single output bits of an IO-Link device; the only place that writes output process data."""

from .api import IfmError, data_value
from .const import port_path
from .decoder import decode_outputs, encode_outputs

# Reported by the master as long as no output data has been written since its start.
NO_OUTPUT_DATA = 530


def enabled_outputs(assignment, profile):
    """Keys of the outputs the user has released for this port, in profile order."""
    released = assignment.get("outputs", [])
    return [output["key"] for output in profile.get("outputs", []) if output["key"] in released]


async def write_outputs(coordinator, port, changes, released=None):
    """Change outputs without touching the others; outputs that are not released are always written as off.

    All outputs share one telegram, so this is a read-modify-write under a lock per port. Device and
    port mode are read fresh, the saved state may lag behind a swapped device or a changed port.
    """
    async with coordinator.output_lock(port):
        assignment = coordinator.entry.options.get("ports", {}).get(str(port), {})
        profile = coordinator.library.all.get(assignment.get("profile"), {})
        if not profile.get("outputs"):
            raise ValueError("Das Geräteprofil hat keine Ausgänge")
        if released is None:
            released = enabled_outputs(assignment, profile)
        if set(changes) - set(released):
            raise ValueError("Ausgang ist nicht freigegeben")
        mode_path, pdout_path = f"/iolinkmaster/port[{port}]/mode", port_path(port, "pdout")
        names = ("status", "vendorid", "deviceid")
        response = await coordinator.client.multi([mode_path, pdout_path, *(port_path(port, name) for name in names)])
        status, vendor, device = (data_value(response, port_path(port, name)) for name in names)
        if data_value(response, mode_path) != 3:
            raise ValueError("Port ist nicht im IO-Link-Modus")
        if status != 2:
            raise ValueError("Kein verbundenes IO-Link-Gerät")
        matches = profile.get("match", [])
        if matches and {"vendorid": vendor, "deviceid": device} not in matches:
            raise ValueError("Gerätekennung passt nicht zum zugewiesenen Profil")
        raw = data_value(response, pdout_path)
        if raw is None and (response.get(pdout_path) or {}).get("code") == NO_OUTPUT_DATA:
            raw = "00" * profile["output_length"]
        current = decode_outputs(profile, raw)
        if not current:
            # Never guess: writing would switch off every other output.
            raise ValueError("Aktueller Zustand der Ausgänge nicht lesbar; es wurde nichts geschaltet")
        target = encode_outputs(profile, {key: changes.get(key, current[key]) for key in released})
        await coordinator.client.write_process_output(port, target)
        actual = data_value(await coordinator.client.multi([pdout_path]), pdout_path)
        if not isinstance(actual, str) or actual.upper() != target:
            raise IfmError("Ausgänge geschrieben, der zurückgelesene Zustand weicht aber ab")
        item = (coordinator.data or {}).get(str(port))
        if item is not None:
            item["pdout"], item["outputs"] = target, decode_outputs(profile, target)


async def withdraw_outputs(coordinator, port, released):
    """Switch off outputs that are on but no longer released, before their switches disappear.

    Returns False if the device cannot be reached right now.
    """
    item = (coordinator.data or {}).get(str(port), {})
    if not item.get("connected") or item.get("error") or item.get("mode") != 3:
        return False
    if any(on for key, on in item.get("outputs", {}).items() if key not in released):
        await write_outputs(coordinator, port, {}, released)
    return True
