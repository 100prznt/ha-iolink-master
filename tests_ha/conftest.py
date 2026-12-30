"""Tests against a real Home Assistant core (pytest-homeassistant-custom-component)."""

import pytest


@pytest.fixture(autouse=True)
def _enable_custom_integrations(enable_custom_integrations):
    return enable_custom_integrations


@pytest.fixture(autouse=True)
def _no_reported_usage(caplog):
    """Home Assistant reports deprecated calls and blocking file access as "Detected ..."."""
    yield
    assert [r.getMessage() for r in caplog.get_records("call") if r.getMessage().startswith("Detected ")] == []
