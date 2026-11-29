"""Explicit idempotent schema/index maintenance; never runs during app startup."""
import json

from backend.config import load_config
from backend.database import (get_database, require_test_credentials,
                              validate_storage_config)
from backend.validators.core import INDEXES, validator


class SchemaConflict(ValueError):
    pass


def maintenance_database(config):
    validate_storage_config(config, maintenance=True)
    if config['BIOLAB_ENV'] not in {'development', 'testing'}:
        raise SchemaConflict('Maintenance chỉ chạy trên development/testing đã cấp.')
    if config['BIOLAB_ENV'] == 'development' and config['MONGODB_DB_NAME'] != 'biolab_dev':
        raise SchemaConflict('Phiên local chỉ cho ghi biolab_dev.')
    if config['BIOLAB_ENV'] == 'testing':
        require_test_credentials(config)
    return get_database(config)


def provision(config, checkpoint=None):
    db = maintenance_database(config)
    checkpoints = []
    for name, indexes in INDEXES.items():
        expected = validator(name)
        existing = list(db.list_collections(filter={'name': name}))
        if not existing:
            db.create_collection(name, validator=expected, validationLevel='strict', validationAction='error')
        else:
            options = existing[0].get('options', {})
            if options.get('validator') and options['validator'] != expected:
                raise SchemaConflict('Validator conflict; cần kế hoạch migration, không tự ghi đè.')
            if not options.get('validator'):
                db.command('collMod', name, validator=expected, validationLevel='strict', validationAction='error')
            elif (options.get('validationLevel', 'strict') != 'strict'
                  or options.get('validationAction', 'error') != 'error'):
                raise SchemaConflict('Validation policy conflict; cần kế hoạch migration.')
        collection = db[name]
        current = list(collection.list_indexes())
        for index_name, keys, unique in indexes:
            for index in current:
                if index['name'] == index_name or list(index['key'].items()) == keys:
                    if (index['name'] != index_name or list(index['key'].items()) != keys
                            or bool(index.get('unique')) != unique or index.get('sparse')
                            or 'expireAfterSeconds' in index or 'partialFilterExpression' in index
                            or 'collation' in index):
                        raise SchemaConflict('Index conflict; cần kế hoạch migration, không drop/reset.')
            collection.create_index(keys, name=index_name, unique=unique)
        verified = list(db.list_collections(filter={'name': name}))[0]['options']
        if verified.get('validator') != expected:
            raise SchemaConflict('Không xác minh được validator sau maintenance.')
        checkpoints.append(name)
        if checkpoint is not None:
            checkpoint({'collection': name, 'status': 'verified'})
    return {'collections': checkpoints, 'status': 'ready'}


def main():
    try:
        config = load_config()
        import os
        config['LOCAL_TEST_CREDENTIAL_EXCEPTION'] = os.environ.get('BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION') == 'true'
        print(json.dumps(provision(config, checkpoint=lambda event: print(json.dumps(event)))))
        return 0
    except Exception:
        print(json.dumps({'status': 'blocked', 'code': 'SCHEMA_MAINTENANCE_FAILED',
                          'message': 'Kiểm tra guard/quyền/network hoặc schema/index conflict; không drop/reset.'}))
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
