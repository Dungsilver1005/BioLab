"""Account validation and password handling; no client-controlled roles."""
from datetime import datetime, timezone
import re

from pymongo.errors import DuplicateKeyError
from werkzeug.security import check_password_hash, generate_password_hash


class APIError(ValueError):
    def __init__(self, status, code, message):
        self.status, self.code, self.message = status, code, message
        super().__init__(message)


def username_value(value):
    if not isinstance(value, str):
        raise APIError(400, 'INVALID_INPUT', 'Tên đăng nhập không hợp lệ.')
    value = value.strip().lower()
    if not re.fullmatch('[a-z0-9_]{3,32}', value):
        raise APIError(400, 'INVALID_INPUT', 'Tên đăng nhập cần 3–32 chữ thường, số hoặc dấu gạch dưới.')
    return value


def password_value(value):
    if not isinstance(value, str) or not 8 <= len(value) <= 128:
        raise APIError(400, 'INVALID_INPUT', 'Mật khẩu cần 8–128 ký tự.')
    return value


def create_account(repository, username, display_name, password, *, role='student'):
    username = username_value(username)
    password = password_value(password)
    if not isinstance(display_name, str) or not 1 <= len(display_name.strip()) <= 60:
        raise APIError(400, 'INVALID_INPUT', 'Tên hiển thị cần 1–60 ký tự.')
    if role not in {'student', 'teacher'}:
        raise APIError(400, 'INVALID_INPUT', 'Vai trò không hợp lệ.')
    password_hash = generate_password_hash(password)
    try:
        return repository.create(username, display_name.strip(), password_hash, role, datetime.now(timezone.utc))
    except DuplicateKeyError:
        raise APIError(409, 'USERNAME_TAKEN', 'Tên đăng nhập đã được sử dụng.') from None


def authenticate(repository, username, password, dummy_hash):
    username = username_value(username)
    password = password_value(password)
    record = repository.credentials(username)
    valid = check_password_hash(record['password_hash'] if record else dummy_hash, password)
    if not record or not valid:
        raise APIError(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập hoặc mật khẩu không đúng.')
    return record
