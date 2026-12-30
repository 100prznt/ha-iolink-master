"""Take over data from the former integration domain ``ifm_iolink`` (up to 0.9.x)."""

import json

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import callback
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.storage import Store

from .const import DOMAIN, STATIC_URL

LEGACY_DOMAIN = "ifm_iolink"
MARKER = "migrated_from"


async def import_storage(hass):
    """Copy profiles and backups once; the former files stay untouched."""
    for name in ("profiles", "parameter_backups", "restore_reports"):
        store = Store(hass, 1, f"{DOMAIN}.{name}")
        if await store.async_load() is not None:
            continue
        if saved := await Store(hass, 1, f"{LEGACY_DOMAIN}.{name}").async_load():
            text = json.dumps(saved).replace(f"/{LEGACY_DOMAIN}_static/", f"{STATIC_URL}/")
            await store.async_save(json.loads(text))


async def adopt_entry(hass, entry, backups):
    """Move assignments, devices, entities and backups of the same master to this entry."""
    if MARKER in entry.data:
        return
    legacy = next((e for e in hass.config_entries.async_entries(LEGACY_DOMAIN) if e.unique_id == entry.unique_id), None)
    if legacy is None:
        return
    if legacy.state is ConfigEntryState.LOADED:
        raise ConfigEntryNotReady(
            f"Die alte Integration ist noch aktiv: custom_components/{LEGACY_DOMAIN} löschen und Home Assistant neu starten"
        )
    await backups.move(legacy.entry_id, entry.entry_id)
    _move_registries(hass, legacy, entry)
    hass.config_entries.async_update_entry(
        entry, title=legacy.title, options={**legacy.options}, data={**entry.data, MARKER: legacy.entry_id}
    )


@callback
def _move_registries(hass, legacy, entry):
    devices, entities = dr.async_get(hass), er.async_get(hass)
    moved = dr.async_entries_for_config_entry(devices, legacy.entry_id)
    # Devices must know the new entry before, and lose the former one after, their entities move.
    for device in moved:
        identifiers = {(DOMAIN if domain == LEGACY_DOMAIN else domain, key) for domain, key in device.identifiers}
        devices.async_update_device(device.id, add_config_entry_id=entry.entry_id, new_identifiers=identifiers)
    for entity in er.async_entries_for_config_entry(entities, legacy.entry_id):
        # Home Assistant only keeps a restored placeholder state for entities without integration.
        hass.states.async_remove(entity.entity_id)
        entities.async_update_entity_platform(entity.entity_id, DOMAIN, new_config_entry_id=entry.entry_id)
    for device in moved:
        devices.async_update_device(device.id, remove_config_entry_id=legacy.entry_id)
