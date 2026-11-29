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

# Freeze the exact Phase3 validators for an explicit, guarded additive migration.
# Never broaden or rewrite any of the three original v1 state branches.
LEGACY_SCHEMAS = deepcopy(SCHEMAS)
def unique_array(items, maximum):
    return array(items, maximum) | {'uniqueItems': True}


def specimen_data(samples):
    return obj({'sample': {'bsonType': ['string', 'null'], 'enum': [None, *samples]},
        'covered': BOOL, 'mounted': BOOL, 'objective': {'bsonType': 'int', 'enum': [10, 40]},
        'focused': BOOL, 'observed': unique_array({'enum': samples}, 2), 'step': integer(0, 7)})


CUP = obj({'stem': BOOL, 'dye': {'enum': ['clear', 'red', 'blue']}})
TUBE = obj({'starch': BOOL, 'additive': {'bsonType': ['string', 'null'], 'enum': [None, 'water', 'amylase']},
    'iodine': BOOL, 'color': {'bsonType': ['string', 'null'], 'enum': [None, 'amber', 'blue_black']}})
EXTENSION_DATA = {
    'protist-observation': specimen_data(['euglena', 'paramecium']),
    'cell-comparison': specimen_data(['leaf', 'animal']),
    'stem-water-transport': obj({'cups': obj({'control': CUP, 'test': CUP}), 'started': BOOL,
        'elapsed': integer(0, 2), 'observed': unique_array({'enum': ['control', 'test']}, 2), 'step': integer(0, 5)}),
    'starch-digestion': obj({'tubes': obj({'control': TUBE, 'test': TUBE}),
        'temperature': {'enum': ['cold', 'warm', 'boiled']}, 'incubated': BOOL, 'step': integer(0, 6)}),
    'lung-ventilation': obj({'parts': unique_array({'enum': ['tube', 'balloons', 'membrane']}, 3),
        'sealed': BOOL, 'diaphragm': {'enum': ['rest', 'down', 'up']},
        'air': {'enum': ['rest', 'still', 'in', 'out']},
        'observed': unique_array({'enum': ['down', 'up']}, 2), 'step': integer(0, 5)}),
    'mitosis-model': obj({'duplicated': BOOL, 'aligned': unique_array(integer(1, 4), 4),
        'spindle': BOOL, 'separated': BOOL, 'daughter_cells': {'bsonType': 'int', 'enum': [0, 2]}, 'step': integer(0, 5)}),
    'dna-complement': obj({'template': array({'enum': ['A', 'T', 'G', 'C']}, 6, 6) | {'enum': [['A', 'T', 'G', 'C', 'C', 'A']]},
        'pairs': array({'bsonType': ['string', 'null'], 'enum': [None, 'A', 'T', 'G', 'C']}, 6, 6), 'step': integer(0, 5)}),
}
STATE['oneOf'].extend(obj({'experiment_id': {'enum': [slug]}, 'version': {'bsonType': 'int', 'enum': [1]},
    'status': STATUS, 'data': data}) for slug, data in EXTENSION_DATA.items())
DATA.update(EXTENSION_DATA)
SLUGS.extend(EXTENSION_DATA)
ACTION_PARAMS['use_tool'] = obj({
    'tool': {'enum': ['forceps', 'onion_sample', 'dropper', 'coverslip', 'prepared_slide',
        'euglena_sample', 'paramecium_sample', 'leaf_sample', 'animal_sample', 'water',
        'celery', 'dye_red', 'dye_blue', 'scissors', 'starch', 'amylase', 'iodine',
        'tube', 'balloons', 'membrane', 'chromosome_1', 'chromosome_2', 'chromosome_3', 'chromosome_4', 'spindle', 'A', 'T', 'G', 'C']},
    'target': {'enum': ['onion', 'slide', 'microscope', 'control', 'test', 'chamber', 'equator', 'cell',
        'position_1', 'position_2', 'position_3', 'position_4', 'position_5', 'position_6']}})
ACTION_PARAMS.update({
    'advance_time': obj({}), 'incubate': obj({}), 'duplicate': obj({}), 'separate': obj({}), 'divide': obj({}),
    'set_temperature': obj({'value': {'enum': ['cold', 'warm', 'boiled']}}),
    'set_seal': obj({'sealed': BOOL}), 'move_diaphragm': obj({'direction': {'enum': ['down', 'up']}}),
})
SCHEMAS['action_logs']['properties']['action_type'] = text(64, enum=list(ACTION_PARAMS))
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
