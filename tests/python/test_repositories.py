from datetime import datetime, timezone, timedelta
from types import SimpleNamespace

from bson import ObjectId
from pymongo.errors import DuplicateKeyError
import pytest

from backend.database import get_client, get_database, transaction_options
from backend.repositories.users import UsersRepository
from backend.repositories.experiments import ExperimentsRepository
from backend.repositories.attempts import AttemptsRepository
from backend.repositories.action_logs import ActionLogsRepository
from backend.services.serialization import (parse_id, InvalidId, user_dto, experiment_dto, attempt_dto,
                                             log_dto, utc_string)
from scripts.create_indexes import provision
from scripts.seed_database import seed


@pytest.mark.parametrize('value', [None, {}, {'$ne': None}, 'ABCDEF0123456789abcdef01', 'wrong', 123])
def test_invalid_object_ids_are_rejected(value):
    with pytest.raises(InvalidId):
        parse_id(value)


def test_date_mapping_and_operator_rejection():
    oid = ObjectId()
    assert parse_id(str(oid)) == oid
    assert utc_string(datetime(2026, 11, 29, 7, tzinfo=timezone(timedelta(hours=7)))) == '2026-11-29T00:00:00.000Z'
    with pytest.raises(ValueError):
        UsersRepository(SimpleNamespace(users=None)).credentials({'$ne': ''})
    with pytest.raises(ValueError):
        ExperimentsRepository(SimpleNamespace(experiments=None)).by_slug({'$gt': ''})


@pytest.fixture
def store(atlas_config):
    provision(atlas_config)
    seed(atlas_config)
    db = get_database(atlas_config)
    users = UsersRepository(db)
    now = datetime.now(timezone.utc)
    owner = users.create('repo_' + str(ObjectId()), 'Người thử', 'fixture-hash', 'student', now)
    other = users.create('repo_' + str(ObjectId()), 'Người khác', 'fixture-hash', 'student', now)
    try:
        yield db, owner, other, now
    finally:
        ids = [doc['_id'] for doc in db.attempts.find({'student_id': {'$in': [owner['_id'], other['_id']]}})]
        db.action_logs.delete_many({'attempt_id': {'$in': ids}})
        db.attempts.delete_many({'student_id': {'$in': [owner['_id'], other['_id']]}})
        db.users.delete_many({'_id': {'$in': [owner['_id'], other['_id']]}})


def test_real_projection_id_date_sort_and_owner_filter(store):
    db, owner, other, now = store
    users, experiments, attempts = UsersRepository(db), ExperimentsRepository(db), AttemptsRepository(db)
    profile = users.profile(owner['_id'])
    assert 'password_hash' not in profile and 'password_hash' not in user_dto(owner)
    assert users.credentials(owner['username'])['password_hash'] == 'fixture-hash'
    experiment = experiments.by_slug('onion-epidermis')
    assert experiments.by_id(experiment['_id'])['slug'] == experiment['slug']
    assert '_id' not in experiments.list_public()[0]
    assert experiment_dto(experiment)['id'] == 'onion-epidermis'
    state = {'experiment_id': experiment['slug'], 'version': 1, 'status': 'active',
             'data': {'step': 0, 'objective': None, 'focused': False}}
    first = attempts.create(owner['_id'], experiment['_id'], 1, state, now)
    second = attempts.create(owner['_id'], experiment['_id'], 1, state, now)
    foreign = attempts.create(other['_id'], experiment['_id'], 1, state, now)
    assert attempts.owned(first['_id'], other['_id']) is None
    assert attempts.owned(foreign['_id'], owner['_id']) is None
    assert [item['_id'] for item in attempts.list_owned(owner['_id'])] == sorted([first['_id'], second['_id']], reverse=True)
    assert len(attempts.list_owned(owner['_id'], experiment['_id'], limit=1, offset=1)) == 1
    dto = attempt_dto(attempts.owned(first['_id'], owner['_id']), experiment['slug'])
    assert dto['id'] == str(first['_id']) and dto['experiment_id'] == 'onion-epidermis'
    assert dto['started_at'].endswith('Z') and dto['assignment_id'] is None
    assert 'student_id' not in dto and '_id' not in dto


def test_real_transaction_session_cas_and_unique_log(store, atlas_config):
    db, owner, other, now = store
    experiments, attempts, logs = ExperimentsRepository(db), AttemptsRepository(db), ActionLogsRepository(db)
    experiment = experiments.by_slug('onion-epidermis')
    state = {'experiment_id': experiment['slug'], 'version': 1, 'status': 'active',
             'data': {'step': 0, 'objective': None, 'focused': False}}
    attempt = attempts.create(owner['_id'], experiment['_id'], 1, state, now)
    response = {'state': state, 'score': None, 'last_seq': 1, 'rejected_count': 1,
                'accepted': False, 'feedback_code': 'WRONG_TOOL_TARGET'}
    record = {'_id': ObjectId(), 'attempt_id': attempt['_id'], 'seq': 1, 'action_type': 'use_tool',
        'params': {'tool': 'dropper', 'target': 'slide'}, 'accepted': False,
        'feedback_code': 'WRONG_TOOL_TARGET', 'response_json': response, 'created_at': now}
    values = {'state': state, 'score': None, 'last_seq': 1, 'rejected_count': 1,
              'status': 'active', 'completed_at': None}
    with get_client(atlas_config).start_session() as session:
        with session.start_transaction(**transaction_options()):
            assert attempts.owned(attempt['_id'], owner['_id'], session)['last_seq'] == 0
            assert attempts.cas_update(attempt['_id'], owner['_id'], 0, values, session) == 1
            logs.insert(record, session)
    with get_client(atlas_config).start_session() as session:
        with session.start_transaction(**transaction_options()):
            assert attempts.cas_update(attempt['_id'], owner['_id'], 0, values, session) == 0
            assert attempts.cas_update(attempt['_id'], other['_id'], 1, values, session) == 0
    with pytest.raises(DuplicateKeyError):
        logs.insert(record | {'_id': ObjectId()}, None)
    assert logs.replay(attempt['_id'], 1)['response_json'] == response
    public = logs.list_for_attempt(attempt['_id'])
    assert len(public) == 1 and 'response_json' not in public[0]
    assert 'response_json' not in log_dto(record)
    assert logs.list_for_attempt(attempt['_id'], after_seq=1) == []
