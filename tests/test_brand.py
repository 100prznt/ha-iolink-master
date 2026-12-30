import struct
from pathlib import Path

import pytest

BRAND = Path(__file__).resolve().parents[1] / "custom_components/iolink_master/brand"


@pytest.mark.parametrize(("name", "size"), [("icon.png", 256), ("icon@2x.png", 512)])
def test_brand_icon_has_the_size_home_assistant_expects(name, size):
    data = (BRAND / name).read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert struct.unpack(">II", data[16:24]) == (size, size)
