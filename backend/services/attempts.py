"""Authoritative actions: same-session snapshot/log transaction with CAS and replay."""
from copy import deepcopy
from datetime import datetime, timezone

from bson import ObjectId
from pymongo import timeout
from pymongo.errors import DuplicateKeyError, PyMongoError
from pymongo.read_concern import ReadConcern

from backend.database import get_client, get_database, transaction_options
from backend.repositories.attempts import AttemptsRepository
from backend.repositories.action_logs import ActionLogsRepository
from backend.repositories.experiments import ExperimentsRepository
from backend.services.auth import APIError
from backend.services.grading import procedure_score
from backend.services.serialization import attempt_dto
from backend.simulation import SimulationError
from backend.simulation.engine import initial_state, lookup, reduce


def structural_equal(left, right):
    if type(left) is not type(right):
        return False
    if isinstance(left, dict):
        return set(left) == set(right) and all(structural_equal(left[key], right[key]) for key in left)
    if isinstance(left, list):
        return len(left) == len(right) and all(structural_equal(a, b) for a, b in zip(left, right))
    return left == right


def error(status, code, message):
    raise APIError(status, code, message)


def inconsistent():
    error(503, 'INCONSISTENT_ATTEMPT', 'Lượt thực hành không nhất quán. Hãy dừng thao tác và liên hệ người quản trị.')


def snapshot(record, experiments, session=None):
    experiment = experiments.by_id(record['experiment_id'], session)
    if experiment is None:
        inconsistent()
    state = record['state']
    if (state.get('experiment_id') != experiment['slug'] or state.get('version') != record['experiment_version']
            or state.get('status') != record['status'] or record['rejected_count'] > record['last_seq']
            or record['score'] != procedure_score(record['status'], record['rejected_count'])
            or (record['status'] == 'active' and record['completed_at'] is not None)
            or (record['status'] == 'completed' and (record['completed_at'] is None
                or record['completed_at'] < record['started_at']))):
        inconsistent()
    return attempt_dto(record, experiment['slug'])


def create_attempt(config, student_id, slug):
    if not isinstance(slug, str):
        error(400, 'INVALID_INPUT', 'Thí nghiệm phải là ID dạng chuỗi.')
    db = get_database(config)
    experiments = ExperimentsRepository(db)
    experiment = experiments.by_slug(slug)
    if experiment is None:
        error(404, 'NOT_FOUND', 'Không tìm thấy thí nghiệm.')
    try:
        state = initial_state(slug, experiment['version'])
    except SimulationError:
        error(409, 'UNSUPPORTED_EXPERIMENT', 'Phiên bản thí nghiệm chưa được hỗ trợ.')
    record = AttemptsRepository(db).create(student_id, experiment['_id'], experiment['version'],
                                           state, datetime.now(timezone.utc))
    return snapshot(record, experiments)


def get_attempt(config, student_id, attempt_id):
    db = get_database(config)
    record = AttemptsRepository(db).owned(attempt_id, student_id)
    if record is None:
        error(404, 'NOT_FOUND', 'Không tìm thấy lượt thực hành.')
    return snapshot(record, ExperimentsRepository(db))


def list_attempts(config, student_id, slug, limit, offset):
    db = get_database(config)
    experiments = ExperimentsRepository(db)
    experiment = None
    if slug is not None:
        experiment = experiments.by_slug(slug)
        if experiment is None:
            error(404, 'NOT_FOUND', 'Không tìm thấy thí nghiệm.')
    records = AttemptsRepository(db).list_owned(student_id, experiment['_id'] if experiment else None, limit, offset)
    return {'attempts': [snapshot(record, experiments) for record in records], 'limit': limit, 'offset': offset}


def assert_log_consistency(record, logs, session):
    stats = logs.integrity(record['_id'], session)
    seq = record['last_seq']
    if (stats['count'] != seq or stats['rejected'] != record['rejected_count']
            or (seq and (stats['minimum'] != 1 or stats['maximum'] != seq))):
        inconsistent()
    if not seq and not structural_equal(record['state'], initial_state(record['state']['experiment_id'], record['experiment_version'])):
        inconsistent()
    if seq:
        latest = logs.replay(record['_id'], seq, session)
        if latest is None:
            inconsistent()
        response = latest['response_json']
        if (response['accepted'] != latest['accepted'] or response['feedback_code'] != latest['feedback_code']
                or not structural_equal({key: response[key] for key in ('state', 'score', 'last_seq', 'rejected_count')},
                                        {key: record[key] for key in ('state', 'score', 'last_seq', 'rejected_count')})):
            inconsistent()


def replay_result(log, action):
    if not structural_equal({'type': log['action_type'], 'params': log['params']}, action):
        error(409, 'SEQUENCE_CONFLICT', 'Sequence đã được dùng cho thao tác khác. Hãy đồng bộ lượt thực hành.')
    return deepcopy(log['response_json'])


def dispatch(config, student_id, attempt_id, seq, action):
    if type(seq) is not int or not 1 <= seq <= 2147483647:
        error(400, 'INVALID_INPUT', 'Sequence phải là số nguyên dương hợp lệ.')
    db = get_database(config)
    attempts, logs, experiments = AttemptsRepository(db), ActionLogsRepository(db), ExperimentsRepository(db)
    log_id, now = ObjectId(), datetime.now(timezone.utc)
    def callback(session):
        record = attempts.owned(attempt_id, student_id, session)
        if record is None:
            error(404, 'NOT_FOUND', 'Không tìm thấy lượt thực hành.')
        snapshot(record, experiments, session)
        try:
            module = lookup(record['state']['experiment_id'], record['experiment_version'])
            module.validate(action)
        except SimulationError as invalid:
            error(400, invalid.code, 'Thao tác hoặc phiên bản mô phỏng không hợp lệ.')
        assert_log_consistency(record, logs, session)
        previous = logs.replay(attempt_id, seq, session)
        if previous is not None:
            return replay_result(previous, action)
        if seq <= record['last_seq']:
            inconsistent()
        if seq != record['last_seq'] + 1:
            error(409, 'SEQUENCE_CONFLICT', 'Sequence không liên tiếp. Hãy đồng bộ lượt thực hành.')
        if record['status'] == 'completed':
            error(409, 'ATTEMPT_COMPLETED', 'Lượt thực hành đã hoàn thành. Hãy tạo lượt mới.')
        outcome = reduce(record['state'], action)
        rejected = record['rejected_count'] + int(not outcome['accepted'])
        status = outcome['state']['status']
        response = outcome | {'score': procedure_score(status, rejected), 'last_seq': seq, 'rejected_count': rejected}
        values = {'state': outcome['state'], 'status': status, 'last_seq': seq, 'rejected_count': rejected,
                  'score': response['score'], 'completed_at': now if status == 'completed' else None}
        if attempts.cas_update(attempt_id, student_id, record['last_seq'], values, session) != 1:
            error(409, 'SEQUENCE_CONFLICT', 'Lượt thực hành đã thay đổi. Hãy đồng bộ lại.')
        logs.insert({'_id': log_id, 'attempt_id': attempt_id, 'seq': seq,
            'action_type': action['type'], 'params': deepcopy(action['params']),
            'accepted': outcome['accepted'], 'feedback_code': outcome['feedback_code'],
            'response_json': deepcopy(response), 'created_at': now}, session)
        return response
    try:
        with timeout(6):
            with get_client(config).start_session() as session:
                return session.with_transaction(callback, **transaction_options())
    except DuplicateKeyError:
        # The conflicting transaction is over. Majority read confirms the committed winner.
        majority = db.with_options(read_concern=ReadConcern('majority'))
        if AttemptsRepository(majority).owned(attempt_id, student_id) is None:
            error(404, 'NOT_FOUND', 'Không tìm thấy lượt thực hành.')
        log = ActionLogsRepository(majority).replay(attempt_id, seq)
        if log is not None:
            return replay_result(log, action)
        error(503, 'STORAGE_UNAVAILABLE', 'Chưa xác nhận kết quả ghi. Hãy thử lại đúng thao tác và sequence.')
    except (PyMongoError, OSError):
        error(503, 'STORAGE_UNAVAILABLE', 'Chưa xác nhận kết quả ghi. Hãy thử lại đúng thao tác và sequence.')
