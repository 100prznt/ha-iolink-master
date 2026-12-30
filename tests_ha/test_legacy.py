"""Moving from the former domain ifm_iolink must keep the user's configuration."""

from unittest.mock import AsyncMock, patch

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.iolink_master.const import DOMAIN

OLD = "ifm_iolink"
SERIAL = "000123"
IDENTITY = {"model": "AL1350", "serial": SERIAL, "firmware": "1.0", "ports": 4}
PORTS = {"1": {"profile": "pn7096", "name": "Kessel", "location": "Keller", "purpose": "", "mode": 3}}
CONNECTION = {"url": "http://192.168.1.5", "username": "", "password": "", "verify_ssl": True}
PROFILE = {
    "id": "custom_test",
    "name": "Test",
    "manufacturer": "",
    "model": "",
    "image": f"/{OLD}_static/images/pn7096.png",
    "length": 2,
    "fields": [{"key": "value", "name": "Wert", "type": "int", "offset": 0, "length": 2}],
}


@pytest.fixture(autouse=True)
def master():
    path = "custom_components.iolink_master.api.IfmClient."
    with (
        patch(path + "identify", AsyncMock(return_value=IDENTITY)),
        patch(path + "multi", AsyncMock(return_value={})),
        patch(path + "request", AsyncMock(return_value={})),
        patch("homeassistant.components.panel_custom.async_register_panel", AsyncMock()),
        patch("homeassistant.components.frontend.add_extra_js_url"),
    ):
        yield


async def prepare(hass):
    hass.http = AsyncMock()
    hass.config.components.update({"http", "frontend", "panel_custom", "websocket_api", "network"})


def legacy_setup(hass, hass_storage):
    legacy = MockConfigEntry(
        domain=OLD, unique_id=SERIAL, title="Heizung", data=CONNECTION, options={"interval": 7, "ports": PORTS}
    )
    legacy.add_to_hass(hass)
    for name, data in {
        "profiles": {"custom_test": PROFILE},
        "parameter_backups": {legacy.entry_id: {"1": {"complete": True}}},
    }.items():
        hass_storage[f"{OLD}.{name}"] = {"version": 1, "minor_version": 1, "key": f"{OLD}.{name}", "data": data}
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=legacy.entry_id, identifiers={(OLD, f"{SERIAL}_port_1")}, name="Kessel"
    )
    dr.async_get(hass).async_update_device(device.id, name_by_user="Mein Kessel")
    entity = er.async_get(hass).async_get_or_create(
        "binary_sensor",
        OLD,
        f"{SERIAL}_port_1_connection",
        config_entry=legacy,
        device_id=device.id,
        suggested_object_id="mein_kessel_status",
    )
    hass.states.async_set(entity.entity_id, "unavailable", {"restored": True})
    return legacy, device, entity


def new_entry(hass):
    entry = MockConfigEntry(
        domain=DOMAIN, unique_id=SERIAL, title="IO-Link Master", data=CONNECTION, options={"interval": 2, "ports": {}}
    )
    entry.add_to_hass(hass)
    return entry


async def test_takes_over_everything(hass, hass_storage):
    await prepare(hass)
    legacy, device, entity = legacy_setup(hass, hass_storage)
    entry = new_entry(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()

    assert entry.state is ConfigEntryState.LOADED
    assert entry.title == "Heizung"
    assert entry.options == {"interval": 7, "ports": PORTS}
    moved = er.async_get(hass).async_get(entity.entity_id)
    assert (moved.platform, moved.config_entry_id, moved.device_id) == (DOMAIN, entry.entry_id, device.id)
    kept = dr.async_get(hass).async_get(device.id)
    assert kept.name_by_user == "Mein Kessel"
    assert kept.identifiers == {(DOMAIN, f"{SERIAL}_port_1")}
    assert kept.config_entry_id == entry.entry_id
    assert not hass.states.get(entity.entity_id).attributes.get("restored")
    assert [e.entity_id for e in er.async_get(hass).entities.values() if e.unique_id == entity.unique_id] == [
        entity.entity_id
    ]

    data = hass.data[DOMAIN]
    assert data["parameter_backups"].get(entry.entry_id, 1) == {"complete": True}
    assert data["library"].custom["custom_test"]["image"] == "/iolink_master_static/images/pn7096.png"
    assert hass_storage[f"{OLD}.profiles"]["data"] == {"custom_test": PROFILE}

    # Deleting the former entry must not touch anything that moved, and later changes must stick.
    await hass.config_entries.async_remove(legacy.entry_id)
    await hass.async_block_till_done()
    assert er.async_get(hass).async_get(entity.entity_id)
    assert dr.async_get(hass).async_get(device.id)


async def test_does_not_repeat(hass, hass_storage):
    await prepare(hass)
    legacy_setup(hass, hass_storage)
    entry = new_entry(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    hass.config_entries.async_update_entry(entry, title="Neu", options={"interval": 3, "ports": {}})
    await hass.async_block_till_done()
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert (entry.title, entry.options) == ("Neu", {"interval": 3, "ports": {}})


async def test_waits_while_former_integration_runs(hass, hass_storage):
    await prepare(hass)
    legacy, _, entity = legacy_setup(hass, hass_storage)
    legacy.mock_state(hass, ConfigEntryState.LOADED)
    entry = new_entry(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.SETUP_RETRY
    assert "custom_components/ifm_iolink" in entry.reason
    assert er.async_get(hass).async_get(entity.entity_id).config_entry_id == legacy.entry_id


async def test_plain_setup_without_former_integration(hass):
    await prepare(hass)
    entry = new_entry(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    assert entry.title == "IO-Link Master"


async def test_port_devices_belong_to_the_master(hass):
    await prepare(hass)
    entry = new_entry(hass)
    assert await async_setup_component(hass, DOMAIN, {})
    await hass.async_block_till_done()
    devices = dr.async_get(hass)
    master = devices.async_get_device_by_identifier((DOMAIN, SERIAL), entry.entry_id)
    port = devices.async_get_device_by_identifier((DOMAIN, f"{SERIAL}_port_1"), entry.entry_id)
    assert port.via_device_id == master.id
