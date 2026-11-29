"""Strict BSON schemas for the four Phase 3 collections (simulation v1)."""
from copy import deepcopy

MAX_INT = 2147483647
SLUGS = ['onion-epidermis', 'photosynthesis-light', 'seed-germination']


def obj(properties):
    schema = {'bsonType': 'object', 'additionalProperties': False, 'properties': properties}
    if properties:
        schema['required'] = list(properties)
    return schema


def text(maximum, minimum=1, **extra):
    return {'bsonType': 'string', 'minLength': minimum, 'maxLength': maximum, **extra}


def integer(minimum=0, maximum=MAX_INT):
    return {'bsonType': 'int', 'minimum': minimum, 'maximum': maximum}


def array(items, maximum, minimum=0):
    return {'bsonType': 'array', 'items': items, 'minItems': minimum, 'maxItems': maximum}


OID = {'bsonType': 'objectId'}
DATE = {'bsonType': 'date'}
BOOL = {'bsonType': 'bool'}
NULL_OID = {'bsonType': ['objectId', 'null']}
NULL_DATE = {'bsonType': ['date', 'null']}
SCORE = {'bsonType': ['int', 'null'], 'minimum': 0, 'maximum': 100}
STATUS = {'enum': ['active', 'completed']}
LEVEL = {'bsonType': 'int', 'enum': [0, 25, 50, 75, 100]}
TRAY = obj({'water': BOOL, 'temperature': {'enum': ['suitable', 'cold']}, 'oxygen': BOOL})
DATA = {
    'onion-epidermis': obj({'step': integer(0, 5),
        'objective': {'bsonType': ['int', 'null'], 'enum': [None, 4, 10, 40]}, 'focused': BOOL}),
    'photosynthesis-light': obj({'light': LEVEL, 'co2': LEVEL,
        'trials': array(obj({'light': LEVEL, 'co2': LEVEL,
                            'rate_index': {'bsonType': 'int', 'enum': [0, 40, 70, 90, 100]}}), 10)}),
    'seed-germination': obj({'control': TRAY, 'test': TRAY, 'started': BOOL,
        'day': integer(0, 5), 'history': array(obj({'day': integer(0, 5),
            'control_count': integer(0, 10), 'test_count': integer(0, 10)}), 6)}),
}
STATE = {'oneOf': [obj({'experiment_id': {'enum': [slug]}, 'version': {'bsonType': 'int', 'enum': [1]},
                       'status': STATUS, 'data': data}) for slug, data in DATA.items()]}
RESPONSE = obj({'accepted': BOOL, 'feedback_code': text(64), 'state': STATE,
                'score': SCORE, 'last_seq': integer(), 'rejected_count': integer()})
ACTION_PARAMS = {
    'use_tool': obj({'tool': {'enum': ['forceps', 'onion_sample', 'dropper', 'coverslip', 'prepared_slide']},
                     'target': {'enum': ['onion', 'slide', 'microscope']}}),
    'set_objective': obj({'x': {'bsonType': 'int', 'enum': [4, 10, 40]}}),
    'focus': obj({'mode': {'enum': ['coarse', 'fine']}}),
    'observe': obj({}), 'set_light': obj({'level': LEVEL}), 'set_co2': obj({'level': LEVEL}),
    'run_trial': obj({}), 'finish': obj({}), 'start': obj({}), 'advance_day': obj({}),
    'configure_tray': obj({'tray': {'enum': ['control', 'test']}, **TRAY['properties']}),
}
SCHEMAS = {
    'users': obj({'_id': OID, 'username': text(32, 3, pattern='^[a-z0-9_]{3,32}$'),
        'display_name': text(60), 'password_hash': text(1024),
        'role': {'enum': ['student', 'teacher']}, 'created_at': DATE}),
    'experiments': obj({'_id': OID, 'slug': text(80, pattern='^[a-z0-9]+(-[a-z0-9]+)*$'),
        'version': integer(1), 'title': text(200), 'grade': integer(6, 9), 'description': text(4000),
        'objectives': array(text(500), 30, 1), 'tools': array(text(500), 30, 1),
        'steps': array(obj({'position': integer(1), 'title': text(200), 'instruction': text(2000)}), 50, 1)}),
    'attempts': obj({'_id': OID, 'student_id': OID, 'experiment_id': OID,
        'experiment_version': integer(1), 'assignment_id': NULL_OID,
        'state': STATE, 'status': STATUS, 'last_seq': integer(), 'rejected_count': integer(),
        'score': SCORE, 'started_at': DATE, 'completed_at': NULL_DATE}),
    'action_logs': obj({'_id': OID, 'attempt_id': OID, 'seq': integer(1),
        'action_type': text(64, enum=list(ACTION_PARAMS)), 'params': {'bsonType': 'object'},
        'accepted': BOOL, 'feedback_code': text(64), 'response_json': RESPONSE, 'created_at': DATE}),
}
SCHEMAS['action_logs']['oneOf'] = [
    {'properties': {'action_type': {'enum': [action]}, 'params': params}}
    for action, params in ACTION_PARAMS.items()
]
INDEXES = {
    'users': [('users_username_uq', [('username', 1)], True)],
    'experiments': [('experiments_slug_uq', [('slug', 1)], True)],
    'attempts': [('attempts_student_started', [('student_id', 1), ('started_at', -1), ('_id', -1)], False),
                 ('attempts_experiment', [('experiment_id', 1)], False)],
    'action_logs': [('action_logs_attempt_seq_uq', [('attempt_id', 1), ('seq', 1)], True)],
}


def validator(name):
    return {'$jsonSchema': deepcopy(SCHEMAS[name])}
