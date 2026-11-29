import re

from flask import Blueprint, current_app, request

from backend.routes.auth import current_user, json_body, require_role
from backend.services.auth import APIError
from backend.services.serialization import parse_id
from backend.services import attempts

experiment = Blueprint('attempts', __name__)


@experiment.post('/api/attempts')
@require_role('student')
def create():
    body = json_body(('experiment_id',), ('assignment_id',))
    if body.get('assignment_id') is not None:
        raise APIError(400, 'ASSIGNMENT_NOT_SUPPORTED', 'Chức năng bài giao chưa được hỗ trợ.')
    return attempts.create_attempt(current_app.config, current_user()['_id'], body['experiment_id']), 201


def query_number(name, default, minimum, maximum=None):
    value = request.args.get(name, str(default))
    if not re.fullmatch('[0-9]{1,10}', value):
        raise APIError(400, 'INVALID_INPUT', 'Phân trang không hợp lệ.')
    value = int(value)
    if value < minimum or (maximum is not None and value > maximum):
        raise APIError(400, 'INVALID_INPUT', 'Phân trang không hợp lệ.')
    return value


@experiment.get('/api/attempts')
@require_role('student')
def list_owned():
    if set(request.args) - {'experiment_id', 'limit', 'offset'} or any(len(values) != 1 for _, values in request.args.lists()):
        raise APIError(400, 'INVALID_INPUT', 'Bộ lọc không hợp lệ.')
    return attempts.list_attempts(current_app.config, current_user()['_id'], request.args.get('experiment_id'),
                                  query_number('limit', 20, 1, 100), query_number('offset', 0, 0, 2147483647))


@experiment.get('/api/attempts/<attempt_id>')
@require_role('student')
def detail(attempt_id):
    return attempts.get_attempt(current_app.config, current_user()['_id'], parse_id(attempt_id))


@experiment.post('/api/attempts/<attempt_id>/actions')
@require_role('student')
def action(attempt_id):
    body = json_body(('seq', 'action'))
    return attempts.dispatch(current_app.config, current_user()['_id'], parse_id(attempt_id), body['seq'], body['action'])
