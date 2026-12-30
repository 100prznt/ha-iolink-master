"""The dashboard card's data must reach users without administrator rights."""

from unittest.mock import AsyncMock, patch

from homeassistant.components.frontend import DATA_EXTRA_MODULE_URL
from homeassistant.helpers import device_registry as dr
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.iolink_master.const import DOMAIN, port_path

SM9000 = "custom_310_391_sm9000_0"
IDENTITY = {"model": "AL1350", "serial": "000123", "firmware": "1.0", "ports": 4}


async def test_card_works_without_admin(hass, hass_ws_client, hass_read_only_access_token):
    path = "custom_components.iolink_master.api.IfmClient."
    hass.data[DATA_EXTRA_MODULE_URL] = urls = set()
    hass.config.components.update({"frontend", "panel_custom", "network"})
    MockConfigEntry(
        domain=DOMAIN,
        unique_id="000123",
        title="Heizung",
        data={"url": "http://192.168.1.5"},
        options={"ports": {"1": {"profile": SM9000, "name": "Hauptvolumenstrom"}}},
    ).add_to_hass(hass)
    readings = {"status": 2, "pdin": "00000000" "03BD" "0109", "vendorid": 310, "deviceid": 391}
    response = {port_path(1, name): {"code": 200, "data": value} for name, value in readings.items()}
    with (
        patch(path + "identify", AsyncMock(return_value=IDENTITY)),
        patch(path + "multi", AsyncMock(return_value=response)),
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

    await client.send_json_auto_id({"type": "iolink_master/sensors"})
    (sensor,) = (await client.receive_json())["result"]["sensors"]
    assert (sensor["name"], sensor["model"], sensor["port"]) == ("Hauptvolumenstrom", "SM9000", 1)
    assert sensor["online"] and sensor["connected"] and sensor["error"] is None
    values = {field["name"]: field["value"] for field in sensor["fields"]}
    assert values == {"Totalisator": 0, "Durchfluss": 5.74, "Temperatur": 6.6, "OUT1": True, "OUT2": False}
    assert dr.async_get(hass).async_get(sensor["device_id"]).model == "SM9000"
    assert all(hass.states.get(entity) for entity in [sensor["connection"], *(f["entity_id"] for f in sensor["fields"])])

    await client.send_json_auto_id({"type": "iolink_master/snapshot"})
    assert (await client.receive_json())["error"]["code"] == "unauthorized"
