"""Explicit additive Phase4 BSON migration; no document updates or broad bypass."""
import json
import os

from backend.config import load_config
from backend.validators.core import LEGACY_SCHEMAS, validator
from scripts.create_indexes import SchemaConflict, maintenance_database


def migrate(config):
    db = maintenance_database(config)  # Existing production/namespace/credential guards.
    plan = []
    for name in ('attempts', 'action_logs'):
        collections = list(db.list_collections(filter={'name': name}))
        if not collections:
            raise SchemaConflict('Collection chưa tồn tại; chạy provision mới trước migration.')
        options = collections[0].get('options', {})
        current, expected = options.get('validator'), validator(name)
        if (current not in ({'$jsonSchema': LEGACY_SCHEMAS[name]}, expected)
                or options.get('validationLevel', 'strict') != 'strict'
                or options.get('validationAction', 'error') != 'error'):
            raise SchemaConflict('Validator không phải bản Phase3 hoặc Phase4 đã biết; không tự ghi đè.')
        if db[name].count_documents({'$nor': [expected]}):
            raise SchemaConflict('Có document không tương thích; migration chưa ghi gì.')
        plan.append((name, current != expected, db[name].count_documents({})))
    # DDL is not transactional. Preflight both first; an interrupted run is safely rerunnable.
    for name, needed, count in plan:
        if needed:
            db.command('collMod', name, validator=validator(name), validationLevel='strict', validationAction='error')
        options = list(db.list_collections(filter={'name': name}))[0]['options']
        if (options.get('validator') != validator(name) or options.get('validationLevel') != 'strict'
                or options.get('validationAction') != 'error' or db[name].count_documents({}) != count):
            raise SchemaConflict('Migration chưa xác minh đầy đủ; dừng ghi nghiệp vụ và chạy lại.')
    return {'status': 'ready', 'changed': [name for name, needed, _ in plan if needed],
            'counts_preserved': {name: count for name, _, count in plan}}


def main():
    try:
        config = load_config()
        config['LOCAL_TEST_CREDENTIAL_EXCEPTION'] = os.environ.get('BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION') == 'true'
        print(json.dumps(migrate(config)))
        return 0
    except Exception:
        print(json.dumps({'status': 'blocked', 'code': 'PHASE04_SCHEMA_MIGRATION_FAILED'}))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
