from copy import deepcopy
from bson import ObjectId
from backend.services.serialization import require_oid

FIELDS = ('_id', 'student_id', 'experiment_id', 'experiment_version', 'assignment_id',
          'state', 'status', 'last_seq', 'rejected_count', 'score', 'started_at', 'completed_at')
SNAPSHOT = {key: 1 for key in FIELDS}
UPDATE_FIELDS = {'state', 'status', 'last_seq', 'rejected_count', 'score', 'completed_at'}


def pagination(limit, offset):
    if type(limit) is not int or not 1 <= limit <= 100 or type(offset) is not int or offset < 0:
        raise ValueError('Phân trang không hợp lệ.')


class AttemptsRepository:
    def __init__(self, db):
        self.collection = db.attempts

    def create(self, student_id, experiment_id, version, state, now, session=None):
        record = {'_id': ObjectId(), 'student_id': require_oid(student_id),
            'experiment_id': require_oid(experiment_id), 'experiment_version': version,
            'assignment_id': None, 'state': deepcopy(state), 'status': 'active', 'last_seq': 0,
            'rejected_count': 0, 'score': None, 'started_at': now, 'completed_at': None}
        self.collection.insert_one(record, session=session)
        return record

    def owned(self, attempt_id, student_id, session=None):
        return self.collection.find_one({'_id': require_oid(attempt_id),
            'student_id': require_oid(student_id)}, SNAPSHOT, session=session)

    def list_owned(self, student_id, experiment_id=None, limit=20, offset=0, session=None):
        pagination(limit, offset)
        query = {'student_id': require_oid(student_id)}
        if experiment_id is not None:
            query['experiment_id'] = require_oid(experiment_id)
        return list(self.collection.find(query, SNAPSHOT, session=session)
                    .sort([('started_at', -1), ('_id', -1)]).skip(offset).limit(limit))

    def cas_update(self, attempt_id, student_id, previous_seq, values, session):
        if set(values) != UPDATE_FIELDS or type(previous_seq) is not int or previous_seq < 0:
            raise ValueError('CAS fields không hợp lệ.')
        return self.collection.update_one({'_id': require_oid(attempt_id), 'student_id': require_oid(student_id),
            'last_seq': previous_seq, 'status': 'active'}, {'$set': deepcopy(values)}, session=session).matched_count
