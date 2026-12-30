"""The dashboard card's data must reach users without administrator rights."""

from unittest.mock import AsyncMock, patch

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.iolink_master.const import DOMAIN

IDENTITY = {"model": "AL1350", "serial": "000123", "firmware": "1.0", "ports": 4}


async def test_card_works_without_admin(hass, hass_ws_client, hass_read_only_access_token):
    path = "custom_components.iolink_master.api.IfmClient."
    hass.data[DATA_EXTRA_MODULE_URL] = urls = set()
    hass.config.components.update({"frontend", "panel_custom", "network"})
    MockConfigEntry(domain=DOMAIN, unique_id="000123", title="Heizung", data={"url": "http://192.168.1.5"}).add_to_hass(hass)
    with (
        patch(path + "identify", AsyncMock(return_value=IDENTITY)),
        patch(path + "multi", AsyncMock(return_value={})),
        patch("homeassistant.components.panel_custom.async_register_panel", AsyncMock()),
    ):
        assert await async_setup_component(hass, DOMAIN, {})
        await hass.async_block_till_done()
    assert [url.split("?")[0] for url in urls] == ["/iolink_master_static/card.js"]

    client = await hass_ws_client(hass, hass_read_only_access_token)
    await client.send_json_auto_id({"type": "iolink_master/masters"})
    answer = await client.receive_json()
    (master,) = answer["result"]["masters"]
    assert (master["name"], master["online"], len(master["ports"])) == ("Heizung", True, 4)
    assert all(hass.states.get(entity) for entity in master["entities"].values())

    await client.send_json_auto_id({"type": "iolink_master/snapshot"})
    assert (await client.receive_json())["error"]["code"] == "unauthorized"
