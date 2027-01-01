"""Outputs of IO-Link devices: layout, import and the guarded read-modify-write."""

import asyncio
import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from custom_components.iolink_master.api import IfmError
from custom_components.iolink_master.const import port_path
from custom_components.iolink_master.decoder import decode, decode_outputs, encode_outputs, validate_profile
from custom_components.iolink_master.iodd import import_iodd
from custom_components.iolink_master.outputs import withdraw_outputs, write_outputs

ROOT = Path(__file__).parents[1]
PROFILE = json.loads((ROOT / "custom_components/iolink_master/profiles/ifm_al5121.json").read_text(encoding="utf-8"))
IODD = ROOT / "tests/fixtures/ifm_al5121.zip"
PDOUT, MODE = port_path(1, "pdout"), "/iolinkmaster/port[1]/mode"


class Client:
    def __init__(self, pdout="0000", **state):
        self.state = {"status": 2, "vendorid": 310, "deviceid": 1832, "mode": 3, **state}
        self.pdout, self.writes, self.code, self.stuck = pdout, [], 200, False

    async def multi(self, paths):
        await asyncio.sleep(0)
        values = {port_path(1, k): {"code": 200, "data": v} for k, v in self.state.items() if k != "mode"}
        values[MODE] = {"code": 200, "data": self.state["mode"]}
        values[PDOUT] = {"code": 200, "data": self.pdout} if self.code == 200 else {"code": self.code}
        return {path: values[path] for path in paths}

    async def write_process_output(self, port, raw):
        await asyncio.sleep(0)
        self.writes.append(raw)
        self.code = 200
        if not self.stuck:
            self.pdout = raw


def coordinator(client, released=("mp0", "mp1", "mp9")):
    lock = asyncio.Lock()
    return SimpleNamespace(
        client=client,
        data={"1": {"connected": True, "error": None, "mode": 3, "outputs": decode_outputs(PROFILE, client.pdout)}},
        entry=SimpleNamespace(options={"ports": {"1": {"profile": "ifm_al5121", "outputs": list(released)}}}),
        library=SimpleNamespace(all={"ifm_al5121": PROFILE}),
        output_lock=lambda port: lock,
    )


@pytest.mark.parametrize("raw,key", [("0001", "mp0"), ("0080", "mp7"), ("0100", "mp8"), ("8000", "mp15")])
def test_al5121_bit_positions_match_for_inputs_and_outputs(raw, key):
    assert [k for k, on in decode(PROFILE, raw).items() if on] == [key]
    assert [k for k, on in decode_outputs(PROFILE, raw).items() if on] == [key]
    assert encode_outputs(PROFILE, {key: True}) == raw


def test_shipped_profile_agrees_with_the_manufacturer_iodd():
    (candidate,) = import_iodd(IODD.read_bytes(), "al5121.zip")
    imported = candidate["profile"]
    assert candidate["warnings"] == []
    assert imported["match"] == PROFILE["match"] == [{"vendorid": 310, "deviceid": 1832}]
    assert (imported["length"], imported["output_length"]) == (PROFILE["length"], PROFILE["output_length"]) == (2, 2)
    for group, bit, direction in (("fields", "shift", "DI"), ("outputs", "bit", "DO")):
        expected = {(f"{direction} [{e['key'].upper()}]", e["offset"], e[bit]) for e in PROFILE[group]}
        assert {(e["name"], e["offset"], e[bit]) for e in imported[group]} == expected
        assert len(expected) == 16


def test_import_refuses_output_data_it_does_not_fully_understand():
    import zipfile

    with zipfile.ZipFile(IODD) as archive:
        xml = archive.read("ifm-000728-20260108-IODD1.1.xml").decode()
    start = xml.index('id="D_PO_PD"')
    xml = xml[:start] + xml[start:].replace('xsi:type="BooleanT"', 'xsi:type="UIntegerT" bitLength="1"', 1)
    (candidate,) = import_iodd(xml.encode(), "device.xml")
    assert "outputs" not in candidate["profile"]
    assert any("Ausgangsprozessdaten" in warning for warning in candidate["warnings"])


@pytest.mark.parametrize(
    "change",
    [
        {"output_length": None},
        {"output_length": 1},
        {"outputs": []},
        {"outputs": [{"key": "a", "name": "A", "offset": 0, "bit": 8}]},
        {"outputs": [{"key": "a", "name": "", "offset": 0, "bit": 0}]},
        {"outputs": [{"key": "a", "name": "A", "offset": 0, "bit": 0}, {"key": "b", "name": "B", "offset": 0, "bit": 0}]},
        {"outputs": [{"key": "a", "name": "A", "offset": 0, "bit": 0}, {"key": "a", "name": "B", "offset": 0, "bit": 1}]},
        {"outputs": [{"key": "a", "name": "A", "offset": 0}]},
    ],
)
def test_invalid_output_layouts_are_rejected(change):
    with pytest.raises(ValueError):
        validate_profile({**PROFILE, **change})


def test_switching_keeps_other_outputs_and_clears_unreleased_bits():
    client = Client("8002")  # MP15 is on without being released
    c = coordinator(client)
    asyncio.run(write_outputs(c, 1, {"mp0": True}))
    assert client.writes == ["0003"]
    assert c.data["1"]["pdout"] == "0003" and c.data["1"]["outputs"]["mp0"] is True


def test_simultaneous_changes_do_not_overwrite_each_other():
    client = Client()
    c = coordinator(client)

    async def run():
        await asyncio.gather(*(write_outputs(c, 1, {key: True}) for key in ("mp0", "mp1", "mp9")))

    asyncio.run(run())
    assert client.pdout == "0203"


def test_first_write_after_a_master_restart_starts_from_off():
    client = Client()
    client.code = 530
    asyncio.run(write_outputs(coordinator(client), 1, {"mp1": True}))
    assert client.writes == ["0002"]


@pytest.mark.parametrize(
    "state,code,pdout,changes",
    [
        ({"deviceid": 602}, 200, "0000", {"mp0": True}),
        ({"status": 0}, 200, "0000", {"mp0": True}),
        ({"mode": 2}, 200, "0000", {"mp0": True}),
        ({}, 503, "0000", {"mp0": True}),
        ({}, 200, "00", {"mp0": True}),
        ({}, 200, "0000", {"mp2": True}),  # not released
    ],
)
def test_nothing_is_written_when_the_situation_is_unclear(state, code, pdout, changes):
    client = Client(pdout, **state)
    client.code = code
    with pytest.raises(ValueError):
        asyncio.run(write_outputs(coordinator(client), 1, changes))
    assert client.writes == []


def test_a_write_that_does_not_stick_is_reported():
    client = Client()
    client.stuck = True
    with pytest.raises(IfmError):
        asyncio.run(write_outputs(coordinator(client), 1, {"mp0": True}))


def test_withdrawing_switches_off_only_what_is_no_longer_released():
    client = Client("0003")
    assert asyncio.run(withdraw_outputs(coordinator(client), 1, ["mp1"])) is True
    assert client.writes == ["0002"]
    client = Client("0002")
    assert asyncio.run(withdraw_outputs(coordinator(client), 1, ["mp1"])) is True
    assert client.writes == []
    c = coordinator(Client("0003"))
    c.data["1"]["connected"] = False
    assert asyncio.run(withdraw_outputs(c, 1, [])) is False
