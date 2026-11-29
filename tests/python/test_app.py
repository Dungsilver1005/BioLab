import pytest

from backend.app import create_app


@pytest.fixture
def client():
    return create_app({"TESTING": True, "LOCAL_PUBLIC": True}).test_client()


def test_local_entry_and_health(client):
    page = client.get("/")
    assert page.status_code == 200
    assert 'lang="vi"' in page.text
    assert "BioLab" in page.text
    assert client.get("/api/health").json == {"status": "ok"}
    assert client.get("/api/health").headers["Cache-Control"] == "no-store"


@pytest.mark.parametrize("path", [
    "/css/styles.css", "/js/app.js",
    "/js/simulation/engine.js", "/js/simulation/local-transport.js",
    "/js/simulation/common.js",
    "/js/simulation/microscope.js", "/js/simulation/photosynthesis.js",
    "/js/simulation/germination.js", "/js/views/microscope-view.js",
    "/js/views/photosynthesis-view.js", "/js/views/germination-view.js", "/vendor/chart.js",
])
def test_public_mapping(client, path):
    assert client.get(path).status_code == 200


@pytest.mark.parametrize("path", [
    "/app.py", "/backend/app.py", "/.env", "/.env.example", "/data/experiments.json",
    "/docs/workflow/STATUS.md", "/public/index.html", "/static/js/app.js",
    "/css/../../app.py", "/css/%2e%2e/%2e%2e/app.py", "/assets/..%5c..%5capp.py",
    "/js/.env", "/assets/missing.svg", "/api/missing",
    "/js/simulation/missing.js", "/vendor/package.json", "/vendor/../../backend/app.py",
])
def test_private_and_traversal_paths(client, path):
    response = client.get(path)
    assert response.status_code == 404
    assert response.json["error"]["code"] == "NOT_FOUND"


def test_api_errors(client):
    response = client.post("/api/health")
    assert response.status_code == 405
    assert response.json["error"]["code"] == "METHOD_NOT_ALLOWED"
    assert "GET" in response.headers["Allow"]


def test_production_uses_no_flask_static_adapter():
    app = create_app({"TESTING": True, "LOCAL_PUBLIC": False})
    assert app.static_folder is None
    client = app.test_client()
    assert client.get("/").status_code == 404
    assert client.get("/js/app.js").status_code == 404
    assert client.get("/api/health").status_code == 200
