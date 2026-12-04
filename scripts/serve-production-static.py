"""Loopback-only offline check: public CDN layout + production Flask API + CSP.

This does not emulate or certify Vercel's builder, routing or cloud runtime.
No environment credentials are used and no database is contacted.
"""
import json
import sys
from pathlib import Path

from werkzeug.middleware.shared_data import SharedDataMiddleware
from werkzeug.serving import run_simple

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from backend.app import create_app

app = create_app({"TESTING": True, "BIOLAB_ENV": "testing", "LOCAL_PUBLIC": False,
                  "PERSISTENCE_ENABLED": False, "MONGODB_URI": "", "SECRET_KEY": None})
static = SharedDataMiddleware(app, {"/": str(ROOT / "public")}, cache=False)
headers = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))["headers"][0]["headers"]


def application(environ, start_response):
    if environ.get("PATH_INFO") == "/":
        environ = dict(environ, PATH_INFO="/index.html")

    def secure_response(status, response_headers, exc_info=None):
        return start_response(status, response_headers + [(h["key"], h["value"]) for h in headers], exc_info)

    return static(environ, secure_response)


if __name__ == "__main__":
    run_simple("127.0.0.1", 5071, application, threaded=True)
