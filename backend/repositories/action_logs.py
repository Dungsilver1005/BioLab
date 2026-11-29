from backend.services.serialization import require_oid

SAFE = {key: 1 for key in ('_id', 'attempt_id', 'seq', 'action_type', 'params', 'accepted', 'feedback_code', 'created_at')}


class ActionLogsRepository:
    def __init__(self, db):
        self.collection = db.action_logs

    def replay(self, attempt_id, seq, session=None):
        if type(seq) is not int or seq < 1:
            raise ValueError('Sequence không hợp lệ.')
        return self.collection.find_one({'attempt_id': require_oid(attempt_id), 'seq': seq},
            SAFE | {'response_json': 1}, session=session)

    def list_for_attempt(self, attempt_id, after_seq=0, limit=20, session=None):
        if type(after_seq) is not int or after_seq < 0 or type(limit) is not int or not 1 <= limit <= 100:
            raise ValueError('Phân trang log không hợp lệ.')
        return list(self.collection.find({'attempt_id': require_oid(attempt_id), 'seq': {'$gt': after_seq}},
            SAFE, session=session).sort('seq', 1).limit(limit))

    def insert(self, record, session):
        fields = set(SAFE) | {'response_json'}
        if set(record) != fields:
            raise ValueError('Log fields không hợp lệ.')
        require_oid(record['attempt_id'])
        self.collection.insert_one(record, session=session)

    def integrity(self, attempt_id, session):
        rows = list(self.collection.aggregate([
            {'$match': {'attempt_id': require_oid(attempt_id)}},
            {'$group': {'_id': None, 'count': {'$sum': 1}, 'minimum': {'$min': '$seq'},
                        'maximum': {'$max': '$seq'},
                        'rejected': {'$sum': {'$cond': ['$accepted', 0, 1]}}}},
        ], session=session))
        return rows[0] if rows else {'count': 0, 'minimum': None, 'maximum': None, 'rejected': 0}
