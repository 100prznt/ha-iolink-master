"""Choosing an area in the panel assigns the port device to it."""

import pytest
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.iolink_master.areas import sync_area
from custom_components.iolink_master.const import DOMAIN


@pytest.fixture
def port_device(hass):
    entry = MockConfigEntry(domain=DOMAIN)
    entry.add_to_hass(hass)
    return dr.async_get(hass).async_get_or_create(config_entry_id=entry.entry_id, identifiers={(DOMAIN, "123_port_1")})


def area_of(hass, device):
    return dr.async_get(hass).async_get(device.id).area_id


async def test_area_follows_selection(hass, port_device):
    cellar, garage = (ar.async_get(hass).async_create(name) for name in ("Keller", "Garage"))
    sync_area(hass, "123", 1, "", "Keller")
    assert area_of(hass, port_device) == cellar.id
    sync_area(hass, "123", 1, "Keller", "Garage")
    assert area_of(hass, port_device) == garage.id
    sync_area(hass, "123", 1, "Garage", "")
    assert area_of(hass, port_device) is None


async def test_area_set_in_home_assistant_is_kept(hass, port_device):
    ar.async_get(hass).async_create("Keller")
    garage = ar.async_get(hass).async_create("Garage")
    dr.async_get(hass).async_update_device(port_device.id, area_id=garage.id)
    sync_area(hass, "123", 1, "Keller", "Keller")  # saved without changing the location
    sync_area(hass, "123", 1, "Keller", "Regal links")  # former free text is no area
    sync_area(hass, "123", 1, "Keller", "")
    sync_area(hass, "123", 2, "", "Keller")  # port without a device yet
    assert area_of(hass, port_device) == garage.id
    assert len(ar.async_get(hass).areas) == 2
