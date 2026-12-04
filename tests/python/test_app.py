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
    "/vendor/three.js", "/vendor/three.js.LEGAL.txt", "/vendor/three.LICENSE",
    "/js/simulation3d/core/scene-engine.js",
    "/js/simulation3d/assets/lab-tools.js", "/js/simulation3d/assets/asset-manifest.js",
    "/js/simulation3d/experiments/onion-workbench.js",
    "/js/simulation3d/views/lab3d-view.js",
    "/js/views/lab-mode-view.js",
    "/js/views/scene-diagnostics.js",
    "/js/views/lab-preview-catalog.js",
    "/js/simulation3d/assets/biology-manifest.js",
    "/js/simulation3d/assets/biology-models.js",
    "/js/simulation3d/experiments/experiment-registry.js",
    "/js/simulation3d/experiments/scene-builder.js",
    "/js/simulation3d/experiments/photosynthesis-scene.js",
    "/js/simulation3d/experiments/germination-scene.js",
    "/js/simulation3d/experiments/protist-scene.js",
    "/js/simulation3d/experiments/cell-comparison-scene.js",
    "/js/simulation3d/experiments/water-transport-scene.js",
    "/js/simulation3d/experiments/digestion-scene.js",
    "/js/simulation3d/experiments/ventilation-scene.js",
    "/js/simulation3d/experiments/mitosis-scene.js",
    "/js/simulation3d/experiments/dna-scene.js",

])
def test_public_mapping(client, path):
    assert client.get(path).status_code == 200


@pytest.mark.parametrize("path", [
    "/app.py", "/backend/app.py", "/.env", "/.env.example", "/data/experiments.json",
    "/docs/workflow/STATUS.md", "/public/index.html", "/static/js/app.js",
    "/css/../../app.py", "/css/%2e%2e/%2e%2e/app.py", "/assets/..%5c..%5capp.py",
    "/js/.env", "/assets/missing.svg", "/api/missing",
    "/js/simulation/missing.js", "/vendor/package.json", "/vendor/../../backend/app.py",
    "/node_modules/three/package.json", "/vendor/../node_modules/three/LICENSE",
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
    assert client.get("/vendor/three.js").status_code == 404
    assert client.get("/js/simulation3d/core/scene-engine.js").status_code == 404
    assert client.get("/js/simulation3d/assets/lab-tools.js").status_code == 404
    assert client.get("/js/simulation3d/assets/asset-manifest.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/onion-workbench.js").status_code == 404
    assert client.get("/js/simulation3d/views/lab3d-view.js").status_code == 404
    assert client.get("/js/views/lab-mode-view.js").status_code == 404
    assert client.get("/js/views/lab-preview-catalog.js").status_code == 404
    assert client.get("/js/simulation3d/assets/biology-manifest.js").status_code == 404
    assert client.get("/js/simulation3d/assets/biology-models.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/experiment-registry.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/scene-builder.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/photosynthesis-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/germination-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/protist-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/cell-comparison-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/water-transport-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/digestion-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/ventilation-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/mitosis-scene.js").status_code == 404
    assert client.get("/js/simulation3d/experiments/dna-scene.js").status_code == 404
    assert client.get("/api/health").status_code == 200
