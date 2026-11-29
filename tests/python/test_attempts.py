from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
import json
from pathlib import Path

from bson import ObjectId
from pymongo.collection import Collection
from pymongo.client_session import ClientSession
from pymongo.errors import ConnectionFailure, OperationFailure
import pytest

from backend.app import create_app
from backend.database import get_database
from backend.services.grading import procedure_score
from backend.services.attempts import structural_equal
from scripts.create_indexes import provision
from scripts.seed_database import seed

PASSWORD = 'fixture-password-only'
WRONG = {'type': 'use_tool', 'params': {'tool': 'dropper', 'target': 'slide'}}
RIGHT = {'type': 'use_tool', 'params': {'tool': 'forceps', 'target': 'onion'}}


def test_grading_floor_and_structural_type_equality():
    assert procedure_score('active', 2) is None
    assert procedure_score('completed', 1) == 95
    assert procedure_score('completed', 21) == 0
    assert structural_equal({'a': 1, 'b': [True]}, {'b': [True], 'a': 1})
    assert not structural_equal({'a': True}, {'a': 1})


@pytest.fixture(scope='module')
def attempt_database(atlas_config):
    provision(atlas_config)
    seed(atlas_config)
    return get_database(atlas_config)


@pytest.fixture
def practice(atlas_config, attempt_database):
    app = create_app(atlas_config | {'TESTING': True})
    db = attempt_database
    name = 'practice_' + str(ObjectId())[:12]
    client = app.test_client()
    csrf = client.get('/api/session').json['csrf_token']
    registered = client.post('/api/auth/register', headers={'X-CSRF-Token': csrf},
        json={'username': name, 'display_name': 'Dữ liệu giả', 'password': PASSWORD})
    assert registered.status_code == 201
    user_id = ObjectId(registered.json['user']['id'])
    headers = {'X-CSRF-Token': registered.json['csrf_token']}
    try:
        yield app, db, client, headers, user_id
    finally:
        ids = [row['_id'] for row in db.attempts.find({'student_id': user_id})]
        db.action_logs.delete_many({'attempt_id': {'$in': ids}})
        db.attempts.delete_many({'student_id': user_id})
        db.users.delete_one({'_id': user_id})


def start(practice, slug='onion-epidermis'):
    _, _, client, headers, _ = practice
    response = client.post('/api/attempts', json={'experiment_id': slug}, headers=headers)
    assert response.status_code == 201
    return response.json


def send(practice, attempt_id, seq, action):
    _, _, client, headers, _ = practice
    return client.post('/api/attempts/' + attempt_id + '/actions', json={'seq': seq, 'action': action}, headers=headers)


def test_endpoints_owner_role_body_filters_and_ids(practice):
    app, db, client, headers, user_id = practice
    created = start(practice)
    other = app.test_client()
    csrf = other.get('/api/session').json['csrf_token']
    assert other.get('/api/attempts').status_code == 401
    assert other.post('/api/attempts', json={'experiment_id': 'onion-epidermis'}, headers={'X-CSRF-Token': csrf}).status_code == 401
    for fields in ({'score': 100}, {'state': {}}, {'student_id': str(user_id)}, {'experiment_version': 2}):
        assert client.post('/api/attempts', json={'experiment_id': 'onion-epidermis', **fields}, headers=headers).status_code == 400
    response = client.post('/api/attempts', json={'experiment_id': 'onion-epidermis', 'assignment_id': str(ObjectId())}, headers=headers)
    assert response.status_code == 400 and response.json['error']['code'] == 'ASSIGNMENT_NOT_SUPPORTED'
    assert client.post('/api/attempts', json={'experiment_id': {'$ne': ''}}, headers=headers).status_code == 400
    assert client.post('/api/attempts', json={'experiment_id': 'unknown'}, headers=headers).status_code == 404
    assert client.get('/api/attempts/not-an-id').json['error']['code'] == 'INVALID_ID'
    assert client.get('/api/attempts/' + str(ObjectId())).status_code == 404
    listed = client.get('/api/attempts?experiment_id=onion-epidermis&limit=1&offset=0').json
    assert listed['attempts'][0] == created
    for query in ('limit=true', 'limit=101', 'offset=-1', 'student_id=x', 'limit=1&limit=2'):
        assert client.get('/api/attempts?' + query).status_code == 400
    foreign_id = ObjectId()
    db.attempts.update_one({'_id': ObjectId(created['id'])}, {'$set': {'student_id': foreign_id}})
    try:
        assert client.get('/api/attempts/' + created['id']).status_code == 404
        assert send(practice, created['id'], 1, RIGHT).status_code == 404
        assert client.get('/api/attempts').json['attempts'] == []
    finally:
        db.attempts.update_one({'_id': ObjectId(created['id'])}, {'$set': {'student_id': user_id}})
    db.users.update_one({'_id': user_id}, {'$set': {'role': 'teacher'}})
    assert client.get('/api/attempts').status_code == 403
    assert client.get('/api/attempts/' + created['id']).status_code == 403


def test_grade_95_exact_replay_and_completed_rules(practice):
    _, db, client, _, _ = practice
    attempt = start(practice)
    attempt_id = attempt['id']
    wrong = send(practice, attempt_id, 1, WRONG)
    assert wrong.status_code == 200
    assert wrong.json['state'] == attempt['state'] and wrong.json['rejected_count'] == 1
    assert send(practice, attempt_id, 1, {'params': {'target': 'slide', 'tool': 'dropper'}, 'type': 'use_tool'}).json == wrong.json
    assert send(practice, attempt_id, 1, RIGHT).status_code == 409
    assert send(practice, attempt_id, 3, RIGHT).status_code == 409
    assert send(practice, attempt_id, True, RIGHT).status_code == 400
    assert send(practice, attempt_id, 2, RIGHT | {'extra': 1}).status_code == 400
    pairs = [('forceps', 'onion'), ('onion_sample', 'slide'), ('dropper', 'slide'),
             ('coverslip', 'slide'), ('prepared_slide', 'microscope')]
    actions = [{'type': 'use_tool', 'params': {'tool': tool, 'target': target}} for tool, target in pairs]
    actions += [{'type': 'focus', 'params': {'mode': 'coarse'}}, {'type': 'observe', 'params': {}}]
    for seq, action in enumerate(actions, 2):
        response = send(practice, attempt_id, seq, action)
        assert response.status_code == 200
    assert response.json['score'] == 95 and response.json['state']['status'] == 'completed'
    assert send(practice, attempt_id, 8, actions[-1]).json == response.json
    assert send(practice, attempt_id, 9, actions[-1]).json['error']['code'] == 'ATTEMPT_COMPLETED'
    assert send(practice, attempt_id, 1, WRONG).json == wrong.json
    stored = client.get('/api/attempts/' + attempt_id).json
    assert stored['score'] == 95 and stored['last_seq'] == 8 and stored['completed_at'].endswith('Z')
    assert db.action_logs.count_documents({'attempt_id': ObjectId(attempt_id)}) == 8
    assert start(practice)['state']['data']['step'] == 0
    assert client.get('/api/attempts/' + attempt_id).json == stored


@pytest.mark.parametrize('slug', ['onion-epidermis', 'photosynthesis-light', 'seed-germination'])
def test_all_three_server_paths_match_shared_fixture_until_completed(practice, slug):
    path = Path(__file__).resolve().parents[1] / 'fixtures' / 'simulation' / (slug + '.json')
    case = json.loads(path.read_text(encoding='utf-8'))[0]
    attempt = start(practice, slug)
    seq, rejected = 0, 0
    for entry in case['actions']:
        response = send(practice, attempt['id'], seq + 1, entry['action'])
        if 'expected_error' in entry:
            assert response.status_code == 400
            continue
        expected = entry['expected']
        assert response.status_code == 200
        assert {key: response.json[key] for key in ('accepted', 'feedback_code', 'state')} == expected
        seq += 1
        rejected += int(not expected['accepted'])
        assert response.json['last_seq'] == seq and response.json['rejected_count'] == rejected
        if expected['state']['status'] == 'completed':
            assert response.json['score'] == max(0, 100 - 5 * rejected)
            break
    else:
        pytest.fail('First canonical fixture must complete')


@pytest.mark.parametrize('failure', ['insert', 'update'])
def test_real_transaction_rolls_back_insert_or_update_failure(practice, monkeypatch, failure):
    _, db, _, _, _ = practice
    attempt = start(practice)
    method = 'insert_one' if failure == 'insert' else 'update_one'
    original = getattr(Collection, method)
    def broken(self, *args, **kwargs):
        if self.name == ('action_logs' if failure == 'insert' else 'attempts'):
            raise OperationFailure('Injected write failure')
        return original(self, *args, **kwargs)
    with monkeypatch.context() as patch:
        patch.setattr(Collection, method, broken)
        assert send(practice, attempt['id'], 1, RIGHT).status_code == 503
    stored = db.attempts.find_one({'_id': ObjectId(attempt['id'])})
    assert stored['last_seq'] == 0 and stored['state'] == attempt['state']
    assert db.action_logs.count_documents({'attempt_id': stored['_id']}) == 0
    assert send(practice, attempt['id'], 1, RIGHT).status_code == 200


@pytest.mark.parametrize('same', [True, False])
def test_two_clients_compete_for_sequence_on_replica_set(practice, same):
    app, db, client, headers, _ = practice
    attempt = start(practice)
    cookie = client.get_cookie('session').value
    def one(action):
        with app.test_client() as concurrent:
            concurrent.set_cookie('session', cookie)
            return concurrent.post('/api/attempts/' + attempt['id'] + '/actions',
                json={'seq': 1, 'action': action}, headers=headers)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(one, [RIGHT, deepcopy(RIGHT) if same else WRONG]))
    assert sorted(result.status_code for result in results) == ([200, 200] if same else [200, 409])
    if same:
        assert results[0].json == results[1].json
    assert db.action_logs.count_documents({'attempt_id': ObjectId(attempt['id'])}) == 1
    assert db.attempts.find_one({'_id': ObjectId(attempt['id'])})['last_seq'] == 1


def test_lost_commit_response_retries_exact_log_without_penalty(practice, monkeypatch):
    _, db, _, _, _ = practice
    attempt = start(practice)
    original = ClientSession.commit_transaction
    committed = []
    def lost(self):
        result = original(self)
        if not committed:
            committed.append(True)
            raise ConnectionFailure('Injected lost response after real commit')
        return result
    with monkeypatch.context() as patch:
        patch.setattr(ClientSession, 'commit_transaction', lost)
        response = send(practice, attempt['id'], 1, WRONG)
        assert response.status_code == 503
    replay = send(practice, attempt['id'], 1, WRONG)
    assert replay.status_code == 200 and replay.json['rejected_count'] == 1
    assert db.action_logs.count_documents({'attempt_id': ObjectId(attempt['id'])}) == 1


def test_missing_or_corrupt_latest_log_stops_writes(practice):
    _, db, _, _, _ = practice
    attempt = start(practice)
    assert send(practice, attempt['id'], 1, WRONG).status_code == 200
    log = db.action_logs.find_one({'attempt_id': ObjectId(attempt['id'])})
    db.action_logs.delete_one({'_id': log['_id']})
    assert send(practice, attempt['id'], 1, WRONG).json['error']['code'] == 'INCONSISTENT_ATTEMPT'
    db.action_logs.insert_one(log)
    db.action_logs.update_one({'_id': log['_id']}, {'$set': {'response_json.rejected_count': 0}})
    assert send(practice, attempt['id'], 2, RIGHT).json['error']['code'] == 'INCONSISTENT_ATTEMPT'
    assert db.attempts.find_one({'_id': ObjectId(attempt['id'])})['last_seq'] == 1
