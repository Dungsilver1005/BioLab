from concurrent.futures import ThreadPoolExecutor

import pytest
from pymongo.errors import ServerSelectionTimeoutError

from backend import database
from backend.app import create_app
from backend.config import load_config


URI = "mongodb+srv://fixture_user:fixture_password@cluster.example.mongodb.net/"


@pytest.fixture
def config(monkeypatch):
    monkeypatch.setattr(database, "_clients", {})
    return {"BIOLAB_ENV": "development", "MONGODB_URI": URI,
            "MONGODB_DB_NAME": "biolab_dev", "PERSISTENCE_ENABLED": True,
            "SECRET_KEY": "fixture-stable-development-key"}


@pytest.mark.parametrize("changes", [
    {"BIOLAB_ENV": "invalid"}, {"BIOLAB_ENV": "testing"}, {"BIOLAB_ENV": "preview"},
    {"MONGODB_DB_NAME": "biolab"}, {"MONGODB_DB_NAME": "biolab_test_other"},
    {"MONGODB_DB_NAME": "biolab_dev_../biolab"}, {"MONGODB_DB_NAME": None},
    {"MONGODB_URI": ""}, {"MONGODB_URI": None},
    {"MONGODB_URI": URI + "biolab"}, {"MONGODB_URI": URI + "?tls=false"},
    {"MONGODB_URI": URI + "?tlsAllowInvalidCertificates=true"},
    {"MONGODB_URI": URI + "?tlsInsecure=true"},
    {"MONGODB_URI": URI + "?authSource=biolab"},
    {"MONGODB_URI": "mongodb://localhost:27017/"},
    {"PRODUCTION_MONGODB_URI": URI.replace("fixture_password", "another_password")},
])
def test_config_rejects_wrong_environment_database_tls_and_production_credentials(config, changes, monkeypatch):
    def forbidden(*args, **kwargs):
        pytest.fail("Invalid configuration must not create a client")
    monkeypatch.setattr(database, "MongoClient", forbidden)
    with pytest.raises(database.StorageConfigurationError) as error:
        database.get_client(config | changes)
    assert "fixture_" not in str(error.value)
    assert "mongodb.net" not in str(error.value)


@pytest.mark.parametrize("environment,name", [
    ("development", "biolab_dev"), ("testing", "biolab_test_run_123"),
    ("preview", "biolab_preview_deployment_123"), ("production", "biolab"),
])
def test_environment_names(config, environment, name):
    settings = config | {"BIOLAB_ENV": environment, "MONGODB_DB_NAME": name}
    assert database.validate_storage_config(settings) == (URI, name)
    if environment == "production":
        with pytest.raises(database.StorageConfigurationError):
            database.validate_storage_config(settings, maintenance=True)


def test_reuses_one_bounded_pool_and_isolates_configurations(config, monkeypatch):
    calls = []
    def factory(uri, **options):
        calls.append(options)
        return object()
    monkeypatch.setattr(database, "MongoClient", factory)
    with ThreadPoolExecutor(max_workers=8) as executor:
        clients = list(executor.map(lambda _: database.get_client(config), range(24)))
    assert all(client is clients[0] for client in clients)
    assert len(calls) == 1
    assert database.get_client(config | {"MONGODB_DB_NAME": "biolab_dev_other"}) is not clients[0]
    assert calls[0]["connect"] is False
    assert calls[0]["tls"] is True
    assert calls[0]["tz_aware"] is True
    assert calls[0]["maxPoolSize"] == 5
    assert all(0 < calls[0][key] <= 6000 for key in (
        "timeoutMS", "serverSelectionTimeoutMS", "connectTimeoutMS", "socketTimeoutMS"))


def test_injected_client_database_and_session_are_consistent_and_never_closed_per_request(config):
    calls = []
    class Client:
        def __getitem__(self, name):
            calls.append(name)
            return self
        def command(self, command):
            calls.append(command)
            return {"ok": 1}
        def start_session(self):
            return "injected_session"
        def close(self):
            pytest.fail("Do not close pool during requests")
    injected = Client()
    settings = config | {"MONGODB_CLIENT": injected}
    client = create_app(settings).test_client()
    for _ in range(2):
        assert client.get("/api/ready").json == {"status": "ready"}
    assert database.get_database(settings) is injected
    assert database.start_session(settings) == "injected_session"
    assert calls == ["biolab_dev", "ping", "biolab_dev", "ping", "biolab_dev"]


def test_ready_scrubs_failure_and_guest_catalog_remain_usable(config, monkeypatch):
    def unavailable(*args, **kwargs):
        raise ServerSelectionTimeoutError(URI)
    monkeypatch.setattr(database, "MongoClient", unavailable)
    client = create_app(config).test_client()
    response = client.get("/api/ready")
    assert response.status_code == 503
    assert response.json["error"]["code"] == "STORAGE_UNAVAILABLE"
    assert "fixture_" not in response.text and "mongodb.net" not in response.text
    assert response.headers["Cache-Control"] == "no-store"
    assert client.get("/api/health").json == {"status": "ok"}
    assert client.get("/api/experiments").status_code == 200
    assert client.get("/").status_code == 200


def test_guest_offline_startup_no_client_and_enabled_missing_uri_fails(monkeypatch):
    def forbidden(*args, **kwargs):
        pytest.fail("Offline startup must not create a client")
    monkeypatch.setattr(database, "MongoClient", forbidden)
    client = create_app().test_client()
    assert client.get("/api/ready").status_code == 503
    assert client.get("/api/experiments").status_code == 200
    with pytest.raises(database.StorageConfigurationError):
        create_app({"PERSISTENCE_ENABLED": True})


@pytest.mark.parametrize("environment", ["preview", "production"])
def test_stable_secret_is_required_for_hosted_environment(environment):
    with pytest.raises(database.StorageConfigurationError, match="SECRET_KEY"):
        create_app({"BIOLAB_ENV": environment})


def test_env_mapping_and_flag(monkeypatch):
    monkeypatch.setenv("BIOLAB_ENV", "testing")
    assert load_config()["MONGODB_DB_NAME"] == ""
    monkeypatch.setenv("BIOLAB_PERSISTENCE_ENABLED", "true")
    assert load_config()["PERSISTENCE_ENABLED"] is True
    monkeypatch.setenv("BIOLAB_PERSISTENCE_ENABLED", "perhaps")
    with pytest.raises(ValueError):
        load_config()


@pytest.mark.parametrize("resource", [
    {"db": "biolab", "collection": ""}, {"db": "", "collection": ""},
    {"cluster": True}, {"anyResource": True},
])
def test_test_credentials_reject_effective_privileges_outside_exact_test_database(config, resource):
    class Client:
        def __getitem__(self, name):
            return self
        def command(self, *args, **kwargs):
            return {"authInfo": {"authenticatedUserPrivileges": [{"resource": resource}]}}
    settings = config | {"BIOLAB_ENV": "testing", "MONGODB_DB_NAME": "biolab_test_run",
                         "MONGODB_CLIENT": Client()}
    with pytest.raises(database.StorageConfigurationError):
        database.require_test_credentials(settings)


@pytest.mark.parametrize("name,hosted,allowed", [
    ("biolab_test_p03_20261129", False, True),
    ("biolab_test_other", False, False),
    ("biolab_test_p03_20261129", True, False),
])
def test_d23_exception_is_local_and_exact_target_only(config, monkeypatch, name, hosted, allowed):
    class Client:
        def __getitem__(self, name):
            return self
        def command(self, *args, **kwargs):
            return {"authInfo": {"authenticatedUserPrivileges": [{"resource": {"anyResource": True}}]}}
    if hosted:
        monkeypatch.setenv("VERCEL", "1")
    settings = config | {"BIOLAB_ENV": "testing", "MONGODB_DB_NAME": name,
                         "MONGODB_CLIENT": Client(), "LOCAL_TEST_CREDENTIAL_EXCEPTION": True}
    if allowed:
        database.require_test_credentials(settings)
    else:
        with pytest.raises(database.StorageConfigurationError):
            database.require_test_credentials(settings)


def test_transaction_probe_rejects_standalone_without_starting_session(config):
    class Client:
        @property
        def admin(self):
            return self
        def command(self, command):
            assert command == "hello"
            return {"logicalSessionTimeoutMinutes": 30, "maxWireVersion": 25}
        def start_session(self):
            pytest.fail("Standalone must be rejected before attempting a transaction")
    with pytest.raises(database.StorageUnavailable):
        database.check_transaction_capability(config | {"MONGODB_CLIENT": Client()})


def test_atlas_ping_transaction_and_real_ready(atlas_config):
    # No writes or collection provisioning in this infrastructure task.
    try:
        first = database.get_client(atlas_config)
        assert database.get_client(atlas_config) is first
        database.get_database(atlas_config).command("ping")
        database.check_transaction_capability(atlas_config)
        client = create_app(atlas_config).test_client()
        assert client.get("/api/ready").json == {"status": "ready"}
        assert client.get("/api/health").status_code == 200
    except Exception:
        raise AssertionError("Atlas ping/transaction/readiness gate failed; inspect isolated test configuration.") from None
