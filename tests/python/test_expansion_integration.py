"""Phase4 gate on real Atlas: immutable seed, server scoring, resume, replay, ACL."""
from copy import deepcopy
import json
from pathlib import Path

from bson import ObjectId
import pytest

from backend.app import create_app
from backend.database import get_database
from backend.routes.catalog import CANONICAL,load_catalog
from scripts.create_indexes import provision
from scripts.seed_database import seed

OLD={'onion-epidermis','photosynthesis-light','seed-germination'}
NEW=sorted(set(CANONICAL)-OLD)
FIXTURES=Path(__file__).resolve().parents[1]/'fixtures/simulation'


@pytest.fixture(scope='module')
def expansion_database(atlas_config):
    provision(atlas_config)
    db=get_database(atlas_config)
    before={r['slug']:r for r in db.experiments.find({'slug':{'$in':sorted(OLD)}})}
    assert set(before)==OLD
    seed(atlas_config)
    assert seed(atlas_config)['inserted']==0
    after={r['slug']:r for r in db.experiments.find({'slug':{'$in':sorted(OLD)}})}
    assert before==after
    assert db.experiments.count_documents({})==10
    assert set(db.list_collection_names())=={'users','experiments','attempts','action_logs'}
    return db


def register(app):
    client=app.test_client()
    token=client.get('/api/session').json['csrf_token']
    response=client.post('/api/auth/register',headers={'X-CSRF-Token':token},json={
        'username':'p04_'+str(ObjectId()),'display_name':'Mẫu kiểm thử','password':'fixture-expansion-password'})
    assert response.status_code==201
    return client,{'X-CSRF-Token':response.json['csrf_token']},ObjectId(response.json['user']['id'])


@pytest.mark.parametrize('slug',NEW)
def test_new_lab_server_actions_resume_replay_score_owner_and_new_attempt(atlas_config,expansion_database,slug):
    db=expansion_database
    app=create_app(atlas_config|{'TESTING':True})
    client,headers,user_id=register(app)
    other,other_headers,other_id=register(app)
    try:
        created=client.post('/api/attempts',json={'experiment_id':slug},headers=headers)
        assert created.status_code==201
        start=created.json;attempt_id=start['id'];path='/api/attempts/'+attempt_id
        assert start['last_seq']==0 and start['score'] is None
        assert other.get(path).status_code==404
        case=json.loads((FIXTURES/(slug+'.json')).read_text(encoding='utf-8'))[0]
        seq=rejected=0
        current=deepcopy(start)
        for index,entry in enumerate(case['actions']):
            action=entry['action']
            body=dict(seq=seq+1,action=action)
            response=client.post(path+'/actions',json=body,headers=headers)
            if 'expected_error' in entry:
                assert response.status_code==400
                assert response.json['error']['code']=='INVALID_ACTION'
                assert client.get(path).json==current
            elif current['status']=='completed':
                assert response.status_code==409
                assert response.json['error']['code']=='ATTEMPT_COMPLETED'
                assert client.get(path).json==current
            else:
                assert response.status_code==200,(slug,index,response.json)
                seq+=1
                expected=entry['expected']
                rejected+=int(not expected['accepted'])
                score=max(0,100-5*rejected) if expected['state']['status']=='completed' else None
                assert response.json==expected|dict(last_seq=seq,rejected_count=rejected,score=score)
                # A lost response retried with the same envelope never consumes a seq.
                assert client.post(path+'/actions',json=body,headers=headers).json==response.json
                current=client.get(path).json
                assert current['state']==expected['state']
                assert current['score']==score and current['last_seq']==seq
                if index%5==0:
                    # A new app instance recovers from Atlas, not process state.
                    resumed=create_app(atlas_config|{'TESTING':True}).test_client()
                    resumed.set_cookie('session',client.get_cookie('session').value)
                    assert resumed.get(path).json==current
                assert other.post(path+'/actions',json=body,headers=other_headers).status_code==404
        assert current['status']=='completed' and current['score'] is not None
        logs=list(db.action_logs.find({'attempt_id':ObjectId(attempt_id)}).sort('seq',1))
        assert [log['seq'] for log in logs]==list(range(1,seq+1))
        assert sum(not log['accepted'] for log in logs)==rejected
        assert logs[-1]['response_json']['state']==current['state']
        assert logs[-1]['response_json']['score']==current['score']
        listed=client.get('/api/attempts',query_string={'experiment_id':slug}).json['attempts']
        assert listed==[current]
        assert other.get('/api/attempts').json['attempts']==[]
        fresh=client.post('/api/attempts',json={'experiment_id':slug},headers=headers).json
        assert fresh['id']!=attempt_id and fresh['last_seq']==0 and fresh['state']==start['state']
        assert client.get(path).json==current
        assert db.attempts.count_documents({'student_id':user_id})==2
    finally:
        # Only records created by this test's two opaque IDs are removed.
        users=[user_id,other_id]
        attempts=[r['_id'] for r in db.attempts.find({'student_id':{'$in':users}},{'_id':1})]
        db.action_logs.delete_many({'attempt_id':{'$in':attempts}})
        db.attempts.delete_many({'student_id':{'$in':users}})
        db.users.delete_many({'_id':{'$in':users}})
