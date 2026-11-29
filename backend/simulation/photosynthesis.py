from . import action_shape, int_enum, result

INDICES = {0: 0, 25: 40, 50: 70, 75: 90, 100: 100}


def initial():
    return {'light': 50, 'co2': 100, 'trials': []}


def validate(action):
    action_shape(action, {'set_light': {'level': int_enum(INDICES)},
        'set_co2': {'level': int_enum(INDICES)}, 'run_trial': {}, 'finish': {}})


def reduce(state, action):
    data, kind = state['data'], action['type']
    if kind == 'set_light':
        data['light'] = action['params']['level']
    elif kind == 'set_co2':
        data['co2'] = action['params']['level']
    elif kind == 'run_trial':
        if len(data['trials']) >= 10:
            return result(state, False, 'TRIAL_LIMIT')
        data['trials'].append({'light': data['light'], 'co2': data['co2'],
                              'rate_index': min(INDICES[data['light']], INDICES[data['co2']])})
    else:
        if not all(any(trial['light'] == light and trial['co2'] == 100 for trial in data['trials'])
                   for light in (0, 50, 100)):
            return result(state, False, 'INSUFFICIENT_TRIALS')
        state['status'] = 'completed'
        return result(state, True, 'COMPLETED')
    return result(state)
