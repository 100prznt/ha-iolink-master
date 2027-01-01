"""Pin 4/C-Q as a digital output, and the released outputs of IO-Link devices."""

from homeassistant.components.switch import SwitchEntity
from homeassistant.exceptions import HomeAssistantError

from .api import IfmError
from .entity import IfmEntity
from .outputs import enabled_outputs, write_outputs


async def async_setup_entry(hass, entry, async_add_entities):
    coordinator = entry.runtime_data
    entities = []
    for port in range(1, coordinator.identity["ports"] + 1):
        assignment = entry.options.get("ports", {}).get(str(port), {})
        if assignment.get("mode") == 2:
            entities.append(IfmPin4Switch(coordinator, port))
        profile = coordinator.library.all.get(assignment.get("profile"), {})
        released = enabled_outputs(assignment, profile)
        entities.extend(
            IfmOutputSwitch(coordinator, port, output)
            for output in profile.get("outputs", [])
            if output["key"] in released
        )
    async_add_entities(entities)


class IfmPin4Switch(IfmEntity, SwitchEntity):
    def __init__(self, coordinator, port):
        super().__init__(coordinator, port, kind="pin4_do", name="Digitalausgang (Pin 4)")

    @property
    def is_on(self):
        # pdout reads as an error until the first write after a mode switch; treat that as "off".
        return self.port_data.get("pdout") not in (None, "00")

    @property
    def available(self):
        return super().available and self.port_data.get("assignment", {}).get("mode") == 2

    async def async_turn_on(self, **kwargs):
        await self._write(True)

    async def async_turn_off(self, **kwargs):
        await self._write(False)

    async def _write(self, on):
        try:
            await self.coordinator.client.write_port_output(int(self.port), on)
        except (ValueError, IfmError) as err:
            raise HomeAssistantError(str(err)) from err
        await self.coordinator.async_request_refresh()


class IfmOutputSwitch(IfmEntity, SwitchEntity):
    """One output of an IO-Link device; created only for outputs released in the panel."""

    def __init__(self, coordinator, port, output):
        profile_id = coordinator.entry.options["ports"][str(port)]["profile"]
        super().__init__(coordinator, port, kind=f"{profile_id}_out_{output['key']}", name=output["name"])
        self.output = output["key"]

    @property
    def is_on(self):
        # Unknown until the master holds output data, e.g. after its restart.
        return self.port_data.get("outputs", {}).get(self.output)

    @property
    def available(self):
        return (
            super().available
            and self.port_data.get("connected", False)
            and not self.port_data.get("error")
            and self.port_data.get("mode") == 3
        )

    async def async_turn_on(self, **kwargs):
        await self._write(True)

    async def async_turn_off(self, **kwargs):
        await self._write(False)

    async def _write(self, on):
        try:
            await write_outputs(self.coordinator, int(self.port), {self.output: on})
        except (ValueError, IfmError) as err:
            raise HomeAssistantError(str(err)) from err
        finally:
            await self.coordinator.async_request_refresh()
