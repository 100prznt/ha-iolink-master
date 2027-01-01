"""The profile overview in docs/profiles.md must cover every shipped profile."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parents[1]
PROFILES = ROOT / "custom_components/iolink_master/profiles"


def test_overview_lists_every_profile_with_picture():
    text = (ROOT / "docs/profiles.md").read_text(encoding="utf-8")
    rows = {}
    for line in text.splitlines():
        if match := re.search(r"/profiles/([\w.]+\.json)\)", line):
            rows[match[1]] = line
    assert set(rows) == {path.name for path in PROFILES.glob("*.json")}
    for name, row in rows.items():
        assert (ROOT / "docs" / re.search(r'src="([^"]+)"', row)[1]).is_file(), name
        device = json.loads((PROFILES / name).read_text(encoding="utf-8"))["match"][0]
        assert row.endswith(f"| {device['vendorid']} | {device['deviceid']} |"), name
