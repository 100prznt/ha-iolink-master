"""Keep the Home Assistant area of a port device in line with the port assignment."""

from homeassistant.core import callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr

from .const import DOMAIN


@callback
def sync_area(hass, entry, port, previous, current):
    """Apply a changed location. New devices get their area through ``suggested_area`` instead."""
    if previous == current:
        return
    devices, areas = dr.async_get(hass), ar.async_get(hass)
    device = devices.async_get_device_by_identifier((DOMAIN, f"{entry.unique_id}_port_{port}"), entry.entry_id)
    if device is None:
        return
    if current:
        if area := areas.async_get_area_by_name(current):
            devices.async_update_device(device.id, area_id=area.id)
    elif (area := areas.async_get_area_by_name(previous)) and area.id == device.area_id:
        devices.async_update_device(device.id, area_id=None)
