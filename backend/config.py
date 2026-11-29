"""Environment configuration; no network access or automatic dotenv loading."""

import os


def environment_flag(name, default=False):
    value = os.environ.get(name)
    if value is None:
        return default
    if value.lower() not in {"true", "false", "1", "0"}:
        raise ValueError("Cờ cấu hình môi trường không hợp lệ.")
    return value.lower() in {"true", "1"}


def load_config():
    environment = os.environ.get("BIOLAB_ENV") or os.environ.get("VERCEL_ENV", "development")
    if environment not in {"development", "testing", "preview", "production"}:
        raise ValueError("BIOLAB_ENV không hợp lệ.")
    uri = os.environ.get("MONGODB_URI", "")
    return {
        "BIOLAB_ENV": environment,
        "LOCAL_PUBLIC": environment in {"development", "testing"} and not os.environ.get("VERCEL"),
        "SECRET_KEY": os.environ.get("SECRET_KEY") or None,
        "MONGODB_URI": uri,
        "MONGODB_DB_NAME": os.environ.get("MONGODB_DB_NAME", {
            "development": "biolab_dev", "production": "biolab",
        }.get(environment, "")),
        "PERSISTENCE_ENABLED": environment_flag("BIOLAB_PERSISTENCE_ENABLED", bool(uri)),
        "PRODUCTION_MONGODB_URI": os.environ.get("PRODUCTION_MONGODB_URI", ""),
        "MAX_CONTENT_LENGTH": 32 * 1024,
    }
