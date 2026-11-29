from . import action_shape, int_enum, result

PAIRS = [('forceps', 'onion'), ('onion_sample', 'slide'), ('dropper', 'slide'),
         ('coverslip', 'slide'), ('prepared_slide', 'microscope')]
OBJECTIVES = [4, 10, 40]


def initial():
    return {'step': 0, 'objective': None, 'focused': False}


def validate(action):
    action_shape(action, {
        'use_tool': {'tool': lambda value: value in [pair[0] for pair in PAIRS],
                     'target': lambda value: value in ['onion', 'slide', 'microscope']},
        'set_objective': {'x': int_enum(OBJECTIVES)},
        'focus': {'mode': lambda value: value in ['coarse', 'fine']}, 'observe': {},
    })


def reduce(state, action):
    data, params, kind = state['data'], action['params'], action['type']
    def reject(code):
        return result(state, False, code)
    if kind == 'use_tool':
        if data['step'] >= len(PAIRS) or (params['tool'], params['target']) != PAIRS[data['step']]:
            return reject('WRONG_TOOL_TARGET')
        data['step'] += 1
        if data['step'] == 5:
            data['objective'] = 4
    else:
        if data['step'] < 5:
            return reject('NOT_MOUNTED')
        if kind == 'set_objective':
            objective = params['x']
            if objective > data['objective']:
                if not data['focused']:
                    return reject('FOCUS_FIRST')
                if OBJECTIVES.index(objective) > OBJECTIVES.index(data['objective']) + 1:
                    return reject('START_LOW')
            if objective != data['objective']:
                data['objective'], data['focused'] = objective, False
        elif kind == 'focus':
            if params['mode'] == 'coarse' and data['objective'] != 4:
                return reject('USE_FINE_FOCUS')
            data['focused'] = True
        else:
            if not data['focused']:
                return reject('FOCUS_FIRST')
            state['status'] = 'completed'
            return result(state, True, 'COMPLETED')
    return result(state)
