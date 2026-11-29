from functools import wraps
import hmac
import secrets

import click
from flask import Blueprint, current_app, g, request, session
from werkzeug.security import generate_password_hash

from backend.database import get_database, validate_storage_config
from backend.repositories.users import UsersRepository
from backend.services.auth import APIError, authenticate, create_account
from backend.services.serialization import InvalidId, parse_id, user_dto

auth = Blueprint('auth', __name__)


def json_body(required, optional=()):
    body = request.get_json(silent=True) if request.is_json else None
    if (not isinstance(body, dict) or not set(required) <= set(body)
            or set(body) - set(required) - set(optional)):
        raise APIError(400, 'INVALID_INPUT', 'Dữ liệu JSON thiếu, thừa trường hoặc sai kiểu.')
    return body


def repository():
    if not current_app.config.get('PERSISTENCE_ENABLED'):
        raise APIError(503, 'STORAGE_UNAVAILABLE', 'Chức năng tài khoản chưa được cấu hình lưu trữ.')
    return UsersRepository(get_database(current_app.config))


def current_user():
    if hasattr(g, 'current_user'):
        return g.current_user
    value = session.get('user_id')
    if value is None:
        g.current_user = None
        return None
    try:
        user_id = parse_id(value)
    except InvalidId:
        session.clear()
        g.current_user = None
        return None
    g.current_user = repository().profile(user_id)
    if g.current_user is None:
        session.clear()
    return g.current_user


def require_role(role):
    def decorate(function):
        @wraps(function)
        def wrapped(*args, **kwargs):
            user = current_user()
            if user is None:
                raise APIError(401, 'AUTHENTICATION_REQUIRED', 'Vui lòng đăng nhập.')
            if user['role'] != role:
                raise APIError(403, 'FORBIDDEN', 'Tài khoản không có quyền thực hiện thao tác này.')
            return function(*args, **kwargs)
        return wrapped
    return decorate


def csrf_token():
    if not current_app.secret_key:
        raise APIError(503, 'STORAGE_UNAVAILABLE', 'Chức năng tài khoản cần SECRET_KEY ổn định.')
    if 'csrf_token' not in session:
        session['csrf_token'] = secrets.token_urlsafe(32)
    return session['csrf_token']


def rotate(user=None):
    session.clear()
    if user:
        session['user_id'] = str(user['_id'])
    return {'user': user_dto(user) if user else None, 'csrf_token': csrf_token()}


@auth.get('/api/session')
def get_session():
    if not current_app.secret_key:
        # Offline guest bootstrap has no writable signed session. Auth remains disabled.
        return {'user': None, 'csrf_token': secrets.token_urlsafe(32)}, 200, {'X-BioLab-Auth': 'disabled'}
    user = current_user()
    return {'user': user_dto(user) if user else None, 'csrf_token': csrf_token()}


@auth.post('/api/auth/register')
def register():
    body = json_body(('username', 'display_name', 'password'))
    user = create_account(repository(), **body)
    return rotate(user), 201


@auth.post('/api/auth/login')
def login():
    body = json_body(('username', 'password'))
    user = authenticate(repository(), **body, dummy_hash=current_app.extensions['auth_dummy_hash'])
    return rotate(user)


@auth.post('/api/auth/logout')
def logout():
    json_body(())
    return rotate()


def install_auth(app):
    app.register_blueprint(auth)
    if app.config.get('PERSISTENCE_ENABLED'):
        app.extensions['auth_dummy_hash'] = generate_password_hash(secrets.token_urlsafe(24))

    @app.before_request
    def check_csrf():
        if request.endpoint and request.path.startswith('/api/') and request.method in {'POST', 'PUT', 'PATCH', 'DELETE'}:
            supplied, expected = request.headers.get('X-CSRF-Token', ''), session.get('csrf_token', '')
            origin = request.headers.get('Origin')
            if (not supplied or not expected
                    or not hmac.compare_digest(supplied.encode('utf-8'), expected.encode('utf-8'))
                    or (origin is not None and origin != request.host_url.rstrip('/'))):
                raise APIError(403, 'CSRF_FAILED', 'Phiên bảo mật không hợp lệ. Vui lòng tải lại thông tin phiên.')

    @app.cli.command('create-teacher')
    def create_teacher():
        """Create one teacher using hidden password input; no built-in demo account."""
        username = click.prompt('Tên đăng nhập')
        display_name = click.prompt('Tên hiển thị')
        password = click.prompt('Mật khẩu', hide_input=True, confirmation_prompt=True)
        try:
            validate_storage_config(app.config, maintenance=True)
            create_account(repository(), username, display_name, password, role='teacher')
        except Exception:
            raise click.ClickException('Không thể tạo giáo viên; kiểm tra input, username trùng hoặc cấu hình storage.') from None
        click.echo('Đã tạo tài khoản giáo viên.')
