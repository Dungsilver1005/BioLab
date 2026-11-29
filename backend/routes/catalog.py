"""Read-only public catalog; strict validation prevents leaking unexpected fields."""

import json
from pathlib import Path

from flask import Blueprint, abort, current_app
from pymongo.errors import PyMongoError

from backend.database import get_database, StorageConfigurationError, StorageUnavailable
from backend.repositories.experiments import ExperimentsRepository
from backend.services.serialization import experiment_dto
from backend.services.experiment_content import PRESENTATION_FIELDS

CATALOG_PATH = Path(__file__).resolve().parents[2] / "data" / "experiments.json"
CANONICAL = {"onion-epidermis": (1, 6), "photosynthesis-light": (1, 7), "seed-germination": (1, 7)}
CANONICAL.update({'protist-observation': (1, 6), 'cell-comparison': (1, 6)})
CANONICAL['stem-water-transport'] = (1, 7)
CANONICAL.update({'starch-digestion': (1, 8), 'lung-ventilation': (1, 8)})
CANONICAL.update({'mitosis-model': (1, 9), 'dna-complement': (1, 9)})
SUMMARY_FIELDS = ("id", "version", "title", "grade", "description")
RECORD_FIELDS = set(SUMMARY_FIELDS) | {"objectives", "tools", "steps"}
catalog = Blueprint("catalog", __name__)


class CatalogError(ValueError):
    pass


def _text(value):
    return isinstance(value, str) and bool(value.strip())


def load_catalog(path=CATALOG_PATH):
    try:
        payload = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as error:
        raise CatalogError("Không thể đọc catalog thí nghiệm; kiểm tra file JSON UTF-8.") from error
    valid = isinstance(payload, dict) and set(payload) == {"experiments"}
    records = payload.get("experiments") if valid else None
    if not isinstance(records, list) or len(records) != len(CANONICAL):
        raise CatalogError("Catalog phải có đủ các thí nghiệm canonical đã triển khai.")
    seen = set()
    for record in records:
        if not isinstance(record, dict) or set(record) != RECORD_FIELDS:
            raise CatalogError("Catalog có trường thiếu hoặc không được phép.")
        slug = record["id"]
        if not isinstance(slug, str) or slug not in CANONICAL or slug in seen:
            raise CatalogError("Catalog có ID sai hoặc trùng.")
        seen.add(slug)
        if (type(record["version"]) is not int or type(record["grade"]) is not int
                or (record["version"], record["grade"]) != CANONICAL[slug]):
            raise CatalogError("Catalog sai version hoặc khối lớp theo spec.")
        if not all(_text(record[key]) for key in ("title", "description")):
            raise CatalogError("Catalog thiếu tiêu đề hoặc mô tả.")
        for key in ("objectives", "tools"):
            if not isinstance(record[key], list) or not record[key] or not all(map(_text, record[key])):
                raise CatalogError("Catalog thiếu mục tiêu hoặc dụng cụ hợp lệ.")
        steps = record["steps"]
        if not isinstance(steps, list) or not steps:
            raise CatalogError("Catalog thiếu hướng dẫn.")
        for position, step in enumerate(steps, 1):
            if (not isinstance(step, dict) or set(step) != {"position", "title", "instruction"}
                    or type(step["position"]) is not int or step["position"] != position
                    or not _text(step["title"]) or not _text(step["instruction"])):
                raise CatalogError("Các bước catalog phải có vị trí liên tiếp từ 1 và nội dung đầy đủ.")
    return {record["id"]: record for record in records}


@catalog.get("/api/experiments")
def list_experiments():
    records = catalog_records()
    if isinstance(records, tuple):
        return records
    return {"experiments": [
        {key: record[key] for key in SUMMARY_FIELDS} | {
            key: current_app.extensions['catalog_content'][record['id']][key] for key in PRESENTATION_FIELDS}
        for record in records.values()
    ]}


@catalog.get("/api/experiments/<experiment_id>")
def experiment_detail(experiment_id):
    records = catalog_records()
    if isinstance(records, tuple):
        return records
    record = records.get(experiment_id)
    if record is None:
        abort(404)
    return record | current_app.extensions['catalog_content'][experiment_id]


def catalog_records():
    expected = current_app.extensions['catalog']
    if not current_app.config.get('PERSISTENCE_ENABLED'):
        return expected
    try:
        repository = ExperimentsRepository(get_database(current_app.config))
        records = {record['slug']: experiment_dto(record) for record in repository.list_public()}
        if records != expected:
            raise StorageUnavailable('Catalog không khớp canonical version.')
        return records
    except (PyMongoError, OSError):
        # Public canonical metadata is safe offline; never used for private state or scores.
        return expected
    except (StorageConfigurationError, StorageUnavailable, KeyError, ValueError):
        return {'error': {'code': 'STORAGE_UNAVAILABLE', 'message': 'Danh mục lưu trữ chưa sẵn sàng.'}}, 503
