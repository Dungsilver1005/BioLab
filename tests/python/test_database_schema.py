from copy import deepcopy
from datetime import datetime, timezone

from bson import ObjectId
from pymongo.collection import Collection
from pymongo.errors import DuplicateKeyError, OperationFailure
import pytest

from backend import database
from backend.routes.catalog import load_catalog
from backend.validators.core import INDEXES, validator
from scripts import seed_database
from scripts.create_indexes import SchemaConflict, provision


def user_doc():
    return {'_id': ObjectId(), 'username': 'test_' + str(ObjectId()), 'display_name': 'Dữ liệu giả',
            'password_hash': 'test-hash-not-a-secret', 'role': 'student',
            'created_at': datetime.now(timezone.utc)}


def test_production_guard_precedes_any_connection(monkeypatch):
    monkeypatch.setattr(database, 'MongoClient', lambda *a, **k: pytest.fail('Must reject before network'))
    config = {'BIOLAB_ENV': 'production', 'MONGODB_DB_NAME': 'biolab',
              'MONGODB_URI': 'mongodb+srv://fixture:fixture@cluster.example.mongodb.net/'}
    for operation in (provision, seed_database.seed):
        with pytest.raises(database.StorageConfigurationError):
            operation(config)


def test_provision_partial_failure_and_safe_rerun(atlas_config, monkeypatch):
    original = Collection.create_index
    calls = []
    def interrupted(self, *args, **kwargs):
        calls.append(self.name)
        if len(calls) == 2:
            raise RuntimeError('Injected maintenance interruption')
        return original(self, *args, **kwargs)
    with monkeypatch.context() as patch:
        patch.setattr(Collection, 'create_index', interrupted)
        with pytest.raises(RuntimeError):
            provision(atlas_config)
    assert provision(atlas_config)['collections'] == list(INDEXES)
    assert provision(atlas_config)['status'] == 'ready'
    db = database.get_database(atlas_config)
    for name, expected in INDEXES.items():
        options = list(db.list_collections(filter={'name': name}))[0]['options']
        assert options['validator'] == validator(name)
        assert options['validationLevel'] == 'strict'
        assert options['validationAction'] == 'error'
        indexes = {item['name']: item for item in db[name].list_indexes()}
        for index_name, keys, unique in expected:
            assert list(indexes[index_name]['key'].items()) == keys
            assert bool(indexes[index_name].get('unique')) == unique


def test_seed_twice_preserves_ids_and_canonical_content(atlas_config):
    seed_database.seed(atlas_config)
    db = database.get_database(atlas_config)
    before = {doc['slug']: doc for doc in db.experiments.find({})}
    assert seed_database.seed(atlas_config)['inserted'] == 0
    after = {doc['slug']: doc for doc in db.experiments.find({})}
    assert before == after and len(after) == len(seed_database.catalog_documents())
    for slug, record in load_catalog().items():
        assert {key: value for key, value in after[slug].items() if key not in {'_id', 'slug'}} == {
            key: value for key, value in record.items() if key != 'id'}


def test_real_bson_validation_and_unique_username(atlas_config):
    db = database.get_database(atlas_config)
    good = user_doc()
    db.users.insert_one(good)
    try:
        with pytest.raises(DuplicateKeyError):
            db.users.insert_one(good | {'_id': ObjectId()})
        for change in ({'role': 'admin'}, {'created_at': '2026-11-29'}, {'username': {'$gt': ''}},
                       {'unknown': True}, {'display_name': None}, {'_id': 'not-an-object-id'}):
            with pytest.raises(OperationFailure) as error:
                db.users.insert_one(good | {'_id': ObjectId(), 'username': 'test_' + str(ObjectId())} | change)
            assert error.value.code == 121
        experiment = db.experiments.find_one({})
        with pytest.raises(DuplicateKeyError):
            db.experiments.insert_one(experiment | {'_id': ObjectId()})
    finally:
        db.users.delete_one({'_id': good['_id']})


def test_attempt_and_log_schema_nulls_state_params_unique_sequence(atlas_config):
    db = database.get_database(atlas_config)
    state = {'experiment_id': 'onion-epidermis', 'version': 1, 'status': 'active',
             'data': {'step': 0, 'objective': None, 'focused': False}}
    attempt = {'_id': ObjectId(), 'student_id': ObjectId(), 'experiment_id': db.experiments.find_one({})['_id'],
        'experiment_version': 1, 'assignment_id': None, 'state': state, 'status': 'active',
        'last_seq': 0, 'rejected_count': 0, 'score': None, 'started_at': datetime.now(timezone.utc),
        'completed_at': None}
    response = {'accepted': False, 'feedback_code': 'WRONG_TOOL_TARGET', 'state': state,
                'score': None, 'last_seq': 1, 'rejected_count': 1}
    log = {'_id': ObjectId(), 'attempt_id': attempt['_id'], 'seq': 1, 'action_type': 'use_tool',
        'params': {'tool': 'dropper', 'target': 'slide'}, 'accepted': False,
        'feedback_code': 'WRONG_TOOL_TARGET', 'response_json': response,
        'created_at': datetime.now(timezone.utc)}
    db.attempts.insert_one(attempt)
    db.action_logs.insert_one(log)
    try:
        for change in ({'last_seq': True}, {'assignment_id': 'bad'}, {'score': 101},
                       {'state': state | {'extra': 1}}, {'state': state | {'data': {'step': 0}}},
                       {'completed_at': 'not-a-date'}):
            with pytest.raises(OperationFailure) as error:
                db.attempts.insert_one(attempt | {'_id': ObjectId()} | change)
            assert error.value.code == 121
        with pytest.raises(DuplicateKeyError):
            db.action_logs.insert_one(log | {'_id': ObjectId()})
        for change in ({'seq': 0}, {'accepted': 1}, {'params': {'tool': 'dropper', 'target': 'slide', 'extra': 1}},
                       {'action_type': 'invalid'}, {'params': {'mode': 'fine'}},
                       {'response_json': response | {'score': 101}}):
            with pytest.raises(OperationFailure) as error:
                db.action_logs.insert_one(log | {'_id': ObjectId(), 'seq': 2} | change)
            assert error.value.code == 121
    finally:
        db.action_logs.delete_many({'attempt_id': attempt['_id']})
        db.attempts.delete_one({'_id': attempt['_id']})


def test_seed_conflict_rolls_back_real_transaction(atlas_config, monkeypatch):
    db = database.get_database(atlas_config)
    records = seed_database.catalog_documents()
    temporary = records[0] | {'_id': ObjectId(), 'slug': 'rollback-' + str(ObjectId())}
    conflict = records[1] | {'version': 2}
    monkeypatch.setattr(seed_database, 'catalog_documents', lambda path: [temporary, conflict])
    with pytest.raises(seed_database.SeedConflict):
        seed_database.seed(atlas_config)
    assert db.experiments.find_one({'_id': temporary['_id']}) is None
    assert db.experiments.count_documents({}) == len(load_catalog())


def test_validator_conflict_fails_without_overwrite(atlas_config):
    db = database.get_database(atlas_config)
    original = validator('users')
    changed = deepcopy(original)
    changed['$jsonSchema']['properties']['display_name']['maxLength'] = 59
    db.command('collMod', 'users', validator=changed)
    try:
        with pytest.raises(SchemaConflict):
            provision(atlas_config)
        assert list(db.list_collections(filter={'name': 'users'}))[0]['options']['validator'] == changed
    finally:
        db.command('collMod', 'users', validator=original)
