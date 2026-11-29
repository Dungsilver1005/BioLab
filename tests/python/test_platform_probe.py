import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from pymongo.errors import ServerSelectionTimeoutError

from backend import database
from backend.app import create_app
from backend.config import load_config

FAKE_URI = "mongodb+srv://fixture_user:fixture_password@cluster.example.mongodb.net/"


@pytest.fixture
def config():
    return {"BIOLAB_ENV": "development", "MONGODB_URI": FAKE_URI, "MONGODB_DB_NAME": "biolab_dev"}


@pytest.fixture(autouse=True)
def isolated_clients(monkeypatch):
    monkeypatch.setattr(database, "_clients", {})


@pytest.mark.parametrize("changes", [
    {"BIOLAB_ENV": "production"}, {"BIOLAB_ENV": "preview"}, {"BIOLAB_ENV": "testing"},
    {"MONGODB_DB_NAME": "biolab"}, {"MONGODB_DB_NAME": "biolab_preview_x"},
    {"MONGODB_URI": ""}, {"MONGODB_DB_NAME": ""},
    {"MONGODB_URI": "mongodb://localhost:27017/"},
    {"MONGODB_URI": FAKE_URI + "?tls=false"},
    {"MONGODB_URI": FAKE_URI + "?TLS=false"},
    {"MONGODB_URI": FAKE_URI + "?tlsInsecure=true"},
    {"MONGODB_URI": FAKE_URI + "?tlsAllowInvalidCertificates=true"},
    {"MONGODB_URI": FAKE_URI + "?tlsAllowInvalidHostnames=true"},
    {"MONGODB_URI": FAKE_URI + "biolab"},
    {"MONGODB_URI": "mongodb+srv://user:password@external.example/"},
])
def test_probe_denies_unsafe_or_missing_configuration(config, changes, monkeypatch):
    def forbidden(*args, **kwargs):
        pytest.fail("Invalid config must not construct a client")
    monkeypatch.setattr(database, "MongoClient", forbidden)
    result = database.probe_atlas(config | changes)
    assert result["status"] == "blocked"
    assert "fixture_password" not in json.dumps(result)
    assert "mongodb.net" not in json.dumps(result)


def test_client_reuse_and_explicit_timeouts(config, monkeypatch):
    calls = []
    client = object()
    def factory(uri, **options):
        calls.append((uri, options))
        return client
    monkeypatch.setattr(database, "MongoClient", factory)
    with ThreadPoolExecutor(max_workers=8) as pool:
        clients = list(pool.map(lambda _: database.get_probe_client(config), range(24)))
    assert all(item is client for item in clients)
    assert len(calls) == 1
    options = calls[0][1]
    assert options["tls"] is True
    assert options["tlsAllowInvalidCertificates"] is False
    assert options["tlsAllowInvalidHostnames"] is False
    assert options["connect"] is False
    assert options["maxPoolSize"] == 5
    assert options["minPoolSize"] == 0
    for key in ("serverSelectionTimeoutMS", "connectTimeoutMS", "socketTimeoutMS", "timeoutMS"):
        assert 0 < options[key] <= 6000


def test_probe_only_sends_ping_and_does_not_close_client(config, monkeypatch):
    calls = []
    class Client:
        def __getitem__(self, name):
            calls.append(name)
            return self
        def command(self, command):
            calls.append(command)
            return {"ok": 1}
        def close(self):
            pytest.fail("Do not close reused client per probe")
    monkeypatch.setattr(database, "MongoClient", lambda *a, **k: Client())
    assert database.probe_atlas(config)["status"] == "ok"
    assert calls == ["biolab_dev", "ping"]


def test_probe_scrubs_connection_exceptions(config, monkeypatch, capsys):
    def unavailable(*a, **k):
        raise ServerSelectionTimeoutError(FAKE_URI)
    monkeypatch.setattr(database, "MongoClient", unavailable)
    result = database.probe_atlas(config)
    assert result["code"] == "ATLAS_UNAVAILABLE"
    assert "fixture_password" not in json.dumps(result)
    assert "mongodb.net" not in json.dumps(result)
    assert not capsys.readouterr().out


def test_app_startup_and_health_never_construct_database_client(monkeypatch):
    def forbidden(*a, **k):
        pytest.fail("Startup and liveness must not connect to Atlas")
    monkeypatch.setattr(database, "MongoClient", forbidden)
    client = create_app({"TESTING": True}).test_client()
    assert client.get("/api/health").json == {"status": "ok"}
    assert client.get("/api/experiments").status_code == 200


def test_environment_mapping_disables_local_static_on_vercel(monkeypatch):
    monkeypatch.delenv("BIOLAB_ENV", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("VERCEL_ENV", "preview")
    config = load_config()
    assert config["BIOLAB_ENV"] == "preview"
    assert config["LOCAL_PUBLIC"] is False


def test_vercel_config_uses_native_flask_without_catch_all_rewrite():
    path = Path(__file__).resolve().parents[2] / "vercel.json"
    config = json.loads(path.read_text(encoding="utf-8"))
    assert config["framework"] == "flask"
    assert not {"rewrites", "routes", "builds"}.intersection(config)
    assert config["functions"]["app.py"]["maxDuration"] == 10
