from backend.services.serialization import require_oid

PUBLIC = {key: 1 for key in ('slug', 'version', 'title', 'grade', 'description', 'objectives', 'tools', 'steps')}


class ExperimentsRepository:
    def __init__(self, db):
        self.collection = db.experiments

    def list_public(self, session=None):
        return list(self.collection.find({}, PUBLIC | {'_id': 0}, session=session).sort('slug', 1))

    def by_slug(self, slug, session=None):
        if not isinstance(slug, str):
            raise ValueError('Slug phải là scalar.')
        return self.collection.find_one({'slug': slug}, PUBLIC | {'_id': 1}, session=session)

    def by_id(self, experiment_id, session=None):
        return self.collection.find_one({'_id': require_oid(experiment_id)}, PUBLIC | {'_id': 1}, session=session)
