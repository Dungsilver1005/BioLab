"""Lazy, bounded Atlas pools and session injection; no import/startup I/O."""

import json
import os
import re
from threading import Lock
from urllib.parse import parse_qsl, unquote, urlsplit

from pymongo import MongoClient, ReadPreference
from pymongo.errors import PyMongoError
from pymongo.read_concern import ReadConcern
from pymongo.write_concern import WriteConcern

from backend.config import load_config

_clients = {}
_client_lock = Lock()
CLIENT_OPTIONS = {
    "tls": True,
    "tlsAllowInvalidCertificates": False,
    "tlsAllowInvalidHostnames": False,
    "connect": False,
    "tz_aware": True,
    "serverSelectionTimeoutMS": 4000,
    "connectTimeoutMS": 3000,
    "socketTimeoutMS": 4000,
    "timeoutMS": 6000,
    "maxPoolSize": 5,
    "minPoolSize": 0,
    "maxIdleTimeMS": 60000,
    "appname": "biolab-development-probe",
}


class ProbeConfigurationError(ValueError):
    """Messages contain no user configuration, host or credentials."""


class StorageConfigurationError(ValueError):
    """Safe configuration error, never includes supplied values."""


class StorageUnavailable(RuntimeError):
    """Safe boundary for storage failures."""


def validate_storage_config(config, *, maintenance=False):
    environment = config.get("BIOLAB_ENV")
    database = config.get("MONGODB_DB_NAME")
    patterns = {
        "development": r"biolab_dev(?:_[a-z0-9_]+)?",
        "testing": r"biolab_test_[a-z0-9_]+",
        "preview": r"biolab_preview_[a-z0-9_]+",
        "production": r"biolab",
    }
    if (environment not in patterns or not isinstance(database, str)
            or not re.fullmatch(patterns[environment], database)
            or (maintenance and environment == "production")):
        raise StorageConfigurationError("Database không thuộc môi trường được phép.")
    uri = config.get("MONGODB_URI")
    try:
        parsed = urlsplit(uri) if isinstance(uri, str) else None
        if (not parsed or parsed.scheme != "mongodb+srv" or not parsed.hostname
                or not parsed.hostname.endswith(".mongodb.net")
                or not parsed.username or not parsed.password or parsed.port or parsed.fragment
                or unquote(parsed.path).strip("/") not in {"", database}):
            raise ValueError
        unsafe = {"tlsinsecure", "tlsallowinvalidcertificates", "tlsallowinvalidhostnames"}
        for key, value in parse_qsl(parsed.query):
            key, value = key.lower(), value.lower()
            if ((key in {"tls", "ssl"} and value != "true")
                    or (key in unsafe and value != "false")
                    or (key == "authsource" and value not in {"admin", "$external", database})):
                raise ValueError
        production_uri = config.get("PRODUCTION_MONGODB_URI")
        if environment != "production" and production_uri:
            production = urlsplit(production_uri)
            if (parsed.hostname, unquote(parsed.username)) == (
                    production.hostname, unquote(production.username or "")):
                raise ValueError
    except (TypeError, ValueError):
        raise StorageConfigurationError("Cần URI Atlas TLS và credential riêng đúng môi trường.") from None
    return uri, database


def validate_app_config(config):
    if config.get("BIOLAB_ENV") in {"preview", "production"} and not config.get("SECRET_KEY"):
        raise StorageConfigurationError("Cần SECRET_KEY ổn định cho môi trường này.")
    if config.get("PERSISTENCE_ENABLED"):
        validate_storage_config(config)
        if not config.get('SECRET_KEY'):
            raise StorageConfigurationError('Cần SECRET_KEY ổn định khi bật tài khoản/persistence.')


def get_client(config):
    uri, name = validate_storage_config(config)
    injected = config.get("MONGODB_CLIENT")
    if injected is not None:
        return injected
    # Include database/environment so injected test and runtime configurations cannot share pools.
    key = (config["BIOLAB_ENV"], name, uri)
    with _client_lock:
        if key not in _clients:
            _clients[key] = MongoClient(uri, **CLIENT_OPTIONS)
        return _clients[key]


def get_database(config):
    _, name = validate_storage_config(config)
    return get_client(config)[name]


def start_session(config):
    return get_client(config).start_session()


def transaction_options():
    return {"read_concern": ReadConcern("snapshot"),
            "write_concern": WriteConcern("majority"),
            "read_preference": ReadPreference.PRIMARY,
            "max_commit_time_ms": 3000}


def require_test_credentials(config):
    """Inspect effective privileges before integration tests can read/write a target."""
    validate_storage_config(config, maintenance=True)
    if config["BIOLAB_ENV"] != "testing":
        raise StorageConfigurationError("Integration chỉ cho phép database test riêng.")
    info = get_database(config).command("connectionStatus", showPrivileges=True).get("authInfo", {})
    privileges = info.get("authenticatedUserPrivileges", [])
    # D23: explicitly approved local-only exception for one fixed test target.
    # Never permits a production/preview target or changes maintenance guards.
    local_exception = (config.get("LOCAL_TEST_CREDENTIAL_EXCEPTION") is True
                       and config["MONGODB_DB_NAME"] == "biolab_test_p03_20261129"
                       and not os.environ.get("VERCEL"))
    if local_exception and privileges:
        return
    # Cluster-wide and other-database privileges are unsafe, including inherited custom roles.
    if not privileges or any(
        item.get("resource", {}).get("db") != config["MONGODB_DB_NAME"]
        or item.get("resource", {}).get("cluster")
        or item.get("resource", {}).get("anyResource")
        for item in privileges
    ):
        raise StorageConfigurationError("Credential test phải chỉ có quyền trên database test đã chọn.")


def check_transaction_capability(config):
    """Real read-only transaction: creates no collection, index or business document."""
    client = get_client(config)
    topology = client.admin.command("hello")
    if (topology.get("logicalSessionTimeoutMinutes") is None
            or not (topology.get("setName") or topology.get("msg") == "isdbgrid")
            or topology.get("maxWireVersion", 0) < 7):
        raise StorageUnavailable("Storage chưa hỗ trợ transaction yêu cầu.")
    with start_session(config) as session:
        with session.start_transaction(**transaction_options()):
            get_database(config)["_transaction_probe"].find_one({}, session=session)


def storage_ready(config):
    if not config.get("PERSISTENCE_ENABLED"):
        return False
    try:
        get_database(config).command("ping")
    except (StorageConfigurationError, PyMongoError, OSError, ValueError):
        return False
    return True


def validate_probe_config(config):
    if config.get("BIOLAB_ENV") != "development":
        raise ProbeConfigurationError("Probe chỉ được phép trong môi trường development.")
    uri = config.get("MONGODB_URI", "")
    database = config.get("MONGODB_DB_NAME", "")
    if not uri or not database:
        raise ProbeConfigurationError("Cần cấu hình MONGODB_URI và MONGODB_DB_NAME development.")
    if not isinstance(database, str) or not re.fullmatch(r"biolab_dev(?:_[a-z0-9_]+)?", database):
        raise ProbeConfigurationError("Probe chỉ cho phép database development riêng.")
    try:
        parsed = urlsplit(uri)
        if (parsed.scheme != "mongodb+srv" or not parsed.hostname
                or not parsed.hostname.endswith(".mongodb.net")
                or not parsed.username or not parsed.password or parsed.port or parsed.fragment
                or unquote(parsed.path).strip("/") not in {"", database}):
            raise ValueError
        unsafe = {"tlsinsecure", "tlsallowinvalidcertificates", "tlsallowinvalidhostnames"}
        for key, value in parse_qsl(parsed.query):
            key, value = key.lower(), value.lower()
            if ((key in {"tls", "ssl"} and value != "true") or (key in unsafe and value != "false")):
                raise ValueError
    except (TypeError, ValueError):
        raise ProbeConfigurationError("Cần URI Atlas SRV hợp lệ, TLS an toàn và database development.") from None
    return uri, database


def get_probe_client(config):
    uri, _ = validate_probe_config(config)
    # The lock also protects the first concurrent requests from creating duplicate pools.
    with _client_lock:
        if uri not in _clients:
            _clients[uri] = MongoClient(uri, **CLIENT_OPTIONS)
        return _clients[uri]


def probe_atlas(config):
    try:
        _, database = validate_probe_config(config)
        client = get_probe_client(config)
        client[database].command("ping")
    except ProbeConfigurationError as error:
        return {"status": "blocked", "code": "CONFIGURATION_REQUIRED", "message": str(error)}
    except (PyMongoError, OSError):
        return {"status": "unavailable", "code": "ATLAS_UNAVAILABLE", "message": "Không thể ping Atlas development. Kiểm tra cấu hình, TLS và network allowlist."}
    return {"status": "ok", "code": "ATLAS_PING_OK", "message": "Atlas development ping thành công; không ghi dữ liệu."}


def main():
    try:
        result = probe_atlas(load_config())
    except ValueError:
        result = {"status": "blocked", "code": "CONFIGURATION_REQUIRED", "message": "Cấu hình môi trường không hợp lệ."}
    print(json.dumps(result, ensure_ascii=False))
    return 0 if result["status"] == "ok" else 2


if __name__ == "__main__":
    raise SystemExit(main())
