import json
from pathlib import Path

from custom_components.iolink_master.version import installed_version


def test_installed_version_matches_manifest_file():
    manifest = json.loads(
        (Path(__file__).parents[1] / "custom_components/iolink_master/manifest.json").read_text(encoding="utf-8")
    )
    assert installed_version() == manifest["version"]
