"""Tests against a real Home Assistant core (pytest-homeassistant-custom-component)."""

import pytest


@pytest.fixture(autouse=True)
def _enable_custom_integrations(enable_custom_integrations):
    return enable_custom_integrations
