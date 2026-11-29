"""Canonical v1 catalog seed: validate first, atomic insert/no-op, never overwrite."""
from copy import deepcopy
import json

from bson import ObjectId

from backend.config import load_config
from backend.database import get_client, transaction_options
from backend.routes.catalog import CATALOG_PATH, load_catalog
from scripts.create_indexes import maintenance_database


class SeedConflict(ValueError):
    pass


def catalog_documents(path=CATALOG_PATH):
    records = deepcopy(list(load_catalog(path).values()))
    for record in records:
        if (len(record['title']) > 200 or len(record['description']) > 4000
                or any(not 1 <= len(record[key]) <= 30 or any(len(item) > 500 for item in record[key])
                       for key in ('objectives', 'tools'))
                or len(record['steps']) > 50
                or any(len(step['title']) > 200 or len(step['instruction']) > 2000 for step in record['steps'])):
            raise SeedConflict('Catalog vượt giới hạn schema.')
        record['slug'] = record.pop('id')
        record['_id'] = ObjectId()
    return records


def seed(config, path=CATALOG_PATH):
    records = catalog_documents(path)  # Entire input validation precedes any DB write.
    db = maintenance_database(config)
    indexes = list(db.experiments.list_indexes())
    if not any(i['name'] == 'experiments_slug_uq' and i.get('unique')
               and list(i['key'].items()) == [('slug', 1)] for i in indexes):
        raise SeedConflict('Cần unique slug index trước seed.')
    def callback(session):
        inserted = 0
        for record in records:
            existing = db.experiments.find_one({'slug': record['slug']}, session=session)
            if existing is not None:
                if {k: v for k, v in existing.items() if k != '_id'} != {k: v for k, v in record.items() if k != '_id'}:
                    raise SeedConflict('Catalog/version conflict; không tự ghi đè dữ liệu đã duyệt.')
            else:
                result = db.experiments.update_one({'slug': record['slug']},
                    {'$setOnInsert': record}, upsert=True, session=session)
                inserted += int(result.upserted_id is not None)
        return inserted
    with get_client(config).start_session() as session:
        inserted = session.with_transaction(callback, **transaction_options())
    return {'status': 'ready', 'experiments': len(records), 'inserted': inserted}


def main():
    try:
        import os
        config = load_config()
        config['LOCAL_TEST_CREDENTIAL_EXCEPTION'] = os.environ.get('BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION') == 'true'
        print(json.dumps(seed(config)))
        return 0
    except Exception:
        print(json.dumps({'status': 'blocked', 'code': 'SEED_FAILED',
                          'message': 'Catalog/schema/version/quyền hoặc storage không hợp lệ; seed không hoàn thành.'}))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
