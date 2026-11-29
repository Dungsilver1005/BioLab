import copy
import json

import pytest

from backend.app import create_app
from backend.routes.catalog import CANONICAL, CATALOG_PATH, CatalogError, load_catalog
from scripts.create_indexes import provision
from scripts.seed_database import seed
from backend.services.experiment_content import load_content, CONTENT_FIELDS, PRESENTATION_FIELDS


@pytest.fixture
def client():
    return create_app({"TESTING": True}).test_client()


def test_real_repository_catalog_equals_canonical(atlas_config):
    provision(atlas_config)
    seed(atlas_config)
    client = create_app(atlas_config | {'TESTING': True}).test_client()
    actual = client.get('/api/experiments')
    assert actual.status_code == 200
    assert {row['id'] for row in actual.json['experiments']} == set(CANONICAL)
    for slug, record in load_catalog().items():
        assert client.get('/api/experiments/' + slug).json == record | load_content(CANONICAL)[slug]


def test_list_projection(client):
    response = client.get("/api/experiments")
    assert response.status_code == 200
    records = response.json["experiments"]
    assert {r["id"] for r in records} == set(CANONICAL)
    for record in records:
        assert set(record) == {"id", "version", "title", "grade", "description"} | set(PRESENTATION_FIELDS)
        assert (record["version"], record["grade"]) == CANONICAL[record["id"]]


@pytest.mark.parametrize("slug", CANONICAL)
def test_detail_public_content(client, slug):
    response = client.get(f"/api/experiments/{slug}")
    assert response.status_code == 200
    record = response.json
    assert set(record) == {"id", "version", "title", "grade", "description", "objectives", "tools", "steps"} | CONTENT_FIELDS
    assert record == load_catalog()[slug] | load_content(CANONICAL)[slug]
    assert [s["position"] for s in record["steps"]] == list(range(1, len(record["steps"]) + 1))
    assert "minh họa" in record["description"]


def test_unknown_slug_json_404(client):
    response = client.get("/api/experiments/unknown")
    assert response.status_code == 404
    assert response.json["error"]["code"] == "NOT_FOUND"


def test_catalog_independent_of_working_directory(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    assert len(load_catalog()) == len(CANONICAL)
    assert create_app({"TESTING": True}).test_client().get("/api/experiments").status_code == 200


def test_missing_catalog_fails_startup(tmp_path):
    with pytest.raises(CatalogError, match="Không thể đọc"):
        create_app({"CATALOG_PATH": tmp_path / "missing.json"})


@pytest.mark.parametrize("mutate", [
    lambda p: p["experiments"].pop(),
    lambda p: p["experiments"][0].update(id="unknown"),
    lambda p: p["experiments"][1].update(id="onion-epidermis"),
    lambda p: p["experiments"][0].update(version=2),
    lambda p: p["experiments"][0].update(version=True),
    lambda p: p["experiments"][0].update(grade="6"),
    lambda p: p["experiments"][0].update(answers=["secret"]),
    lambda p: p["experiments"][0].update(objectives=[]),
    lambda p: p["experiments"][0].update(tools=[None]),
    lambda p: p["experiments"][0]["steps"][0].update(position=2),
    lambda p: p["experiments"][0]["steps"][0].update(instruction=""),
])
def test_invalid_catalog_rejected(tmp_path, mutate):
    payload = copy.deepcopy(json.loads(CATALOG_PATH.read_text(encoding="utf-8")))
    mutate(payload)
    path = tmp_path / "invalid.json"
    path.write_text(json.dumps(payload), encoding="utf-8")
    with pytest.raises(CatalogError):
        load_catalog(path)


def test_malformed_catalog_rejected(tmp_path):
    path = tmp_path / "invalid.json"
    path.write_text('{"experiments":', encoding="utf-8")
    with pytest.raises(CatalogError, match="Không thể đọc"):
        load_catalog(path)
