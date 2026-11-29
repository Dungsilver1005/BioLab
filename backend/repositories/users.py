from bson import ObjectId
from backend.services.serialization import require_oid

PROFILE = {key: 1 for key in ('_id', 'username', 'display_name', 'role', 'created_at')}


class UsersRepository:
    def __init__(self, db):
        self.collection = db.users

    def profile(self, user_id, session=None):
        return self.collection.find_one({'_id': require_oid(user_id)}, PROFILE, session=session)

    def credentials(self, username, session=None):
        if not isinstance(username, str):
            raise ValueError('Username phải là scalar.')
        return self.collection.find_one({'username': username}, PROFILE | {'password_hash': 1}, session=session)

    def create(self, username, display_name, password_hash, role, created_at, session=None):
        record = {'_id': ObjectId(), 'username': username, 'display_name': display_name,
                  'password_hash': password_hash, 'role': role, 'created_at': created_at}
        self.collection.insert_one(record, session=session)
        return record
