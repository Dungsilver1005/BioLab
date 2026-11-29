from copy import deepcopy
from datetime import datetime, timezone
import json
from pathlib import Path

from bson import ObjectId
from pymongo.errors import OperationFailure
import pytest

from backend.database import get_database, StorageConfigurationError
from backend.validators.core import LEGACY_SCHEMAS, validator
from backend.simulation.engine import initial_state
from scripts.create_indexes import SchemaConflict
from scripts.migrate_phase04_validators import migrate


def test_original_bson_branches_unchanged_and_new_schemas_stay_strict():
    old=LEGACY_SCHEMAS['attempts']['properties']['state']['oneOf']
    current=validator('attempts')['$jsonSchema']['properties']['state']['oneOf']
    assert current[:3]==old and len(current)==10
    for name in ['users','experiments']:
        assert validator(name)=={'$jsonSchema':LEGACY_SCHEMAS[name]}
    assert all(branch['additionalProperties'] is False and branch['properties']['data']['additionalProperties'] is False for branch in current)


def test_migration_denies_production_before_connecting(monkeypatch):
    from backend import database
    monkeypatch.setattr(database,'MongoClient',lambda *args,**kw:pytest.fail('Must not connect'))
    with pytest.raises(StorageConfigurationError):
        migrate(dict(BIOLAB_ENV='production',MONGODB_DB_NAME='biolab',MONGODB_URI=''))


def test_real_additive_migration_noop_and_unknown_validator_guard(atlas_config):
    db=get_database(atlas_config)
    assert migrate(atlas_config)['changed']==[]  # First migration is an explicit maintenance gate.
    before=validator('attempts')
    altered=validator('action_logs')
    altered['$jsonSchema']['properties']['feedback_code']['maxLength']=63
    db.command('collMod','action_logs',validator=altered,validationLevel='strict',validationAction='error')
    try:
        with pytest.raises(SchemaConflict):migrate(atlas_config)
        assert list(db.list_collections(filter={'name':'attempts'}))[0]['options']['validator']==before
        assert list(db.list_collections(filter={'name':'action_logs'}))[0]['options']['validator']==altered
    finally:
        db.command('collMod','action_logs',validator=validator('action_logs'),validationLevel='strict',validationAction='error')


@pytest.mark.parametrize('slug',['protist-observation','cell-comparison','stem-water-transport','starch-digestion','lung-ventilation','mitosis-model','dna-complement'])
def test_real_new_state_and_action_bson_validation(atlas_config,slug):
    db=get_database(atlas_config)
    experiment=db.experiments.find_one({'slug':slug})
    attempt_id=ObjectId()
    fixture_ids=[attempt_id]
    attempt=dict(_id=attempt_id,student_id=ObjectId(),experiment_id=experiment['_id'],experiment_version=1,
        assignment_id=None,state=initial_state(slug),status='active',last_seq=0,rejected_count=0,score=None,
        started_at=datetime.now(timezone.utc),completed_at=None)
    case=json.loads((Path(__file__).resolve().parents[1]/'fixtures/simulation'/(slug+'.json')).read_text(encoding='utf-8'))[0]
    action=next(entry['action'] for entry in case['actions'] if 'expected_error' not in entry)
    log=dict(_id=ObjectId(),attempt_id=attempt_id,seq=1,action_type=action['type'],params=action['params'],
        accepted=False,feedback_code='FIXTURE_REJECT',response_json=dict(accepted=False,feedback_code='FIXTURE_REJECT',
        state=initial_state(slug),score=None,last_seq=1,rejected_count=1),created_at=datetime.now(timezone.utc))
    try:
        db.attempts.insert_one(attempt)
        db.action_logs.insert_one(log)
        for mutate in [lambda s:s.update(extra=1),lambda s:s['data'].update(extra=1),
                       lambda s:s['data'].update(step=999),lambda s:s.update(version=True)]:
            bad=deepcopy(attempt);bad['_id']=ObjectId();mutate(bad['state'])
            fixture_ids.append(bad['_id'])
            with pytest.raises(OperationFailure) as error:db.attempts.insert_one(bad)
            assert error.value.code==121
        invalid=deepcopy(log);invalid.update(_id=ObjectId(),seq=2);invalid['params']['extra']=1
        with pytest.raises(OperationFailure) as error:db.action_logs.insert_one(invalid)
        assert error.value.code==121
    finally:
        db.action_logs.delete_many({'attempt_id':attempt_id});db.attempts.delete_many({'_id':{'$in':fixture_ids}})
