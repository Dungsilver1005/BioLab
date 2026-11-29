"""Explicit REST DTOs; internal BSON and credentials never serialize implicitly."""
from datetime import datetime, timezone
import re

from bson import ObjectId


class InvalidId(ValueError):
    code = 'INVALID_ID'


def parse_id(value):
    if not isinstance(value, str) or not re.fullmatch('[0-9a-f]{24}', value):
        raise InvalidId('ID không hợp lệ.')
    return ObjectId(value)


def require_oid(value):
    if not isinstance(value, ObjectId):
        raise InvalidId('Repository chỉ nhận ObjectId đã kiểm tra.')
    return value


def utc_string(value):
    if value is None:
        return None
    if not isinstance(value, datetime):
        raise ValueError('Ngày lưu trữ không hợp lệ.')
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def user_dto(record):
    return {'id': str(require_oid(record['_id'])), **{key: record[key] for key in ('username', 'display_name', 'role')}}


def experiment_dto(record):
    return {'id': record['slug'], **{key: record[key] for key in (
        'version', 'title', 'grade', 'description', 'objectives', 'tools', 'steps')}}


def attempt_dto(record, slug):
    return {'id': str(require_oid(record['_id'])), 'experiment_id': slug,
        'experiment_version': record['experiment_version'],
        'assignment_id': str(require_oid(record['assignment_id'])) if record['assignment_id'] else None,
        **{key: record[key] for key in ('state', 'status', 'score', 'last_seq', 'rejected_count')},
        'started_at': utc_string(record['started_at']), 'completed_at': utc_string(record['completed_at'])}


def log_dto(record):
    return {'id': str(require_oid(record['_id'])), **{key: record[key] for key in (
        'seq', 'action_type', 'params', 'accepted', 'feedback_code')}, 'created_at': utc_string(record['created_at'])}
