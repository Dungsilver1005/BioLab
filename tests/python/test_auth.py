from concurrent.futures import ThreadPoolExecutor

from bson import ObjectId
import pytest
from werkzeug.security import check_password_hash

from backend.app import create_app
from backend.database import get_database, StorageConfigurationError
from backend.routes.auth import require_role
from backend.services.auth import APIError, username_value, password_value
from scripts.create_indexes import provision
from scripts.seed_database import seed

PASSWORD = 'fixture-password-only'


def test_auth_validation_and_secret_requirements():
    assert username_value('  Student_01 ') == 'student_01'
    for value in (None, {'$ne': ''}, 'ab', 'có dấu', 'a' * 33):
        with pytest.raises(APIError):
            username_value(value)
    for value in (None, True, 'short', 'x' * 129):
        with pytest.raises(APIError):
            password_value(value)
    with pytest.raises(StorageConfigurationError):
        create_app({'PERSISTENCE_ENABLED': True, 'BIOLAB_ENV': 'development',
            'MONGODB_DB_NAME': 'biolab_dev',
            'MONGODB_URI': 'mongodb+srv://fixture:fixture@cluster.example.mongodb.net/'})


def test_offline_guest_session_without_secret_is_safe():
    client = create_app().test_client()
    response = client.get('/api/session')
    assert response.status_code == 200 and response.json['user'] is None
    assert response.headers['X-BioLab-Auth'] == 'disabled'
    assert client.post('/api/auth/register', json={}, headers={'X-CSRF-Token': response.json['csrf_token']}).status_code == 403
    assert client.get('/').status_code == 200
    assert client.get('/api/experiments').status_code == 200


@pytest.fixture(scope='module')
def auth_database(atlas_config):
    provision(atlas_config)
    seed(atlas_config)
    return get_database(atlas_config)


@pytest.fixture
def account_app(atlas_config, auth_database):
    prefix = 'auth_' + str(ObjectId())[:12]
    app = create_app(atlas_config | {'TESTING': True})
    @app.get('/api/test-student-scope')
    @require_role('student')
    def student_scope():
        return {'ok': True}
    try:
        yield app, auth_database, prefix
    finally:
        auth_database.users.delete_many({'username': {'$regex': '^' + prefix}})


def token(client):
    response = client.get('/api/session')
    assert response.status_code == 200
    return response.json['csrf_token']


def register(client, name, csrf=None, **extra):
    return client.post('/api/auth/register', headers={'X-CSRF-Token': csrf or token(client)},
        json={'username': name, 'display_name': 'Dữ liệu giả', 'password': PASSWORD, **extra})


def test_register_login_logout_rotation_hash_and_cookie(account_app):
    app, db, name = account_app
    client = app.test_client()
    initial = token(client)
    response = register(client, '  ' + name.upper() + '  ', initial)
    assert response.status_code == 201
    user = response.json['user']
    assert user['username'] == name and user['role'] == 'student'
    assert set(user) == {'id', 'username', 'display_name', 'role'}
    assert response.json['csrf_token'] != initial
    assert 'HttpOnly' in response.headers['Set-Cookie'] and 'SameSite=Lax' in response.headers['Set-Cookie']
    stored = db.users.find_one({'username': name})
    assert stored['password_hash'] != PASSWORD and check_password_hash(stored['password_hash'], PASSWORD)
    with client.session_transaction() as cookie:
        assert set(cookie) == {'user_id', 'csrf_token'} and cookie['user_id'] == user['id']
    assert client.post('/api/auth/logout', json={}, headers={'X-CSRF-Token': initial}).status_code == 403
    current = response.json['csrf_token']
    response = client.post('/api/auth/logout', json={}, headers={'X-CSRF-Token': current})
    assert response.status_code == 200 and response.json['user'] is None
    assert response.json['csrf_token'] != current
    assert client.get('/api/test-student-scope').status_code == 401
    csrf = response.json['csrf_token']
    for username, password in ((name, 'wrong-password'), (name + '_absent', PASSWORD)):
        failed = client.post('/api/auth/login', json={'username': username, 'password': password},
                             headers={'X-CSRF-Token': csrf})
        assert failed.status_code == 401 and failed.json['error']['code'] == 'INVALID_CREDENTIALS'
    success = client.post('/api/auth/login', json={'username': name, 'password': PASSWORD},
                          headers={'X-CSRF-Token': csrf})
    assert success.status_code == 200 and success.json['csrf_token'] != csrf
    assert client.get('/api/test-student-scope').status_code == 200
    db.users.update_one({'_id': stored['_id']}, {'$set': {'role': 'teacher'}})
    assert client.get('/api/test-student-scope').status_code == 403
    assert client.get('/api/session').json['user']['role'] == 'teacher'


def test_csrf_input_roles_origin_and_payload_limits(account_app):
    app, db, name = account_app
    client = app.test_client()
    assert client.post('/api/auth/register', json={}).status_code == 403
    csrf = token(client)
    assert register(client, name, csrf, role='teacher').status_code == 400
    assert register(client, {'$ne': ''}, csrf).status_code == 400
    assert register(client, name, csrf, display_name=' ' * 61).status_code == 400
    assert client.post('/api/auth/logout', json={}, headers={'X-CSRF-Token': 'á'}).status_code == 403
    assert client.post('/api/auth/logout', json={}, headers={'X-CSRF-Token': csrf, 'Origin': 'https://evil.example'}).status_code == 403
    assert client.post('/api/auth/logout', data='{}', headers={'X-CSRF-Token': csrf}).status_code == 400
    oversized = client.post('/api/auth/login', json={'username': name, 'password': 'x' * 40000},
                             headers={'X-CSRF-Token': csrf})
    assert oversized.status_code == 413 and oversized.is_json
    with client.session_transaction() as cookie:
        cookie['user_id'] = {'$ne': ''}
    assert client.get('/api/session').json['user'] is None
    assert db.users.find_one({'username': name}) is None


def test_unique_registration_race(account_app):
    app, db, name = account_app
    def one(_):
        with app.test_client() as client:
            return register(client, name).status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = sorted(pool.map(one, range(2)))
    assert statuses == [201, 409]
    assert db.users.count_documents({'username': name}) == 1


def test_teacher_cli_and_secure_hosted_cookie(account_app):
    app, db, name = account_app
    runner = app.test_cli_runner()
    response = runner.invoke(args=['create-teacher'], input=f'{name}\nNgười thử\n{PASSWORD}\n{PASSWORD}\n')
    assert response.exit_code == 0
    assert db.users.find_one({'username': name})['role'] == 'teacher'
    assert PASSWORD not in response.output
    config = dict(app.config) | {'BIOLAB_ENV': 'production', 'MONGODB_DB_NAME': 'biolab',
                                'MONGODB_URI': 'mongodb+srv://fixture:fixture@cluster.example.mongodb.net/'}
    hosted = create_app(config).test_client().get('/api/session')
    assert hosted.status_code == 200 and 'Secure' in hosted.headers['Set-Cookie']
