"""Offline unit tests by default; real Atlas requires an explicit integration gate."""
import os

import pytest

from backend.database import require_test_credentials, validate_storage_config


def pytest_addoption(parser):
    parser.addoption("--atlas-integration", action="store_true", default=False,
                     help="Run against an existing isolated Atlas test database.")


@pytest.fixture(autouse=True)
def isolated_runtime_environment(monkeypatch):
    # A developer's shell must never redirect unit tests to their real database.
    for name in ("MONGODB_URI", "MONGODB_DB_NAME", "BIOLAB_ENV", "VERCEL_ENV", "VERCEL",
                 "BIOLAB_PERSISTENCE_ENABLED", "PRODUCTION_MONGODB_URI", "SECRET_KEY"):
        monkeypatch.delenv(name, raising=False)


@pytest.fixture(scope="session")
def atlas_config(request):
    if not request.config.getoption("--atlas-integration"):
        pytest.skip("Atlas integration NOT RUN: use --atlas-integration and isolated test credentials.")
    config = {
        "BIOLAB_ENV": "testing", "PERSISTENCE_ENABLED": True,
        "SECRET_KEY": "fixture-stable-atlas-integration-key",
        "MONGODB_URI": os.environ.get("BIOLAB_TEST_MONGODB_URI", ""),
        "MONGODB_DB_NAME": os.environ.get("BIOLAB_TEST_DB_NAME", ""),
        "PRODUCTION_MONGODB_URI": os.environ.get("PRODUCTION_MONGODB_URI", ""),
        "LOCAL_TEST_CREDENTIAL_EXCEPTION": os.environ.get("BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION") == "true",
    }
    try:
        validate_storage_config(config, maintenance=True)
        require_test_credentials(config)
    except Exception:
        raise AssertionError("Atlas integration BLOCKED: cần DB test riêng, credential giới hạn và network/TLS hợp lệ.") from None
    return config
