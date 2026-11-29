from . import action_shape, result


def standard():
    return {'water': True, 'temperature': 'suitable', 'oxygen': True}


def initial():
    return {'control': standard(), 'test': standard() | {'water': False},
            'started': False, 'day': 0, 'history': []}


def validate(action):
    action_shape(action, {'configure_tray': {'tray': lambda value: value in ('control', 'test'),
        'water': lambda value: type(value) is bool, 'oxygen': lambda value: type(value) is bool,
        'temperature': lambda value: value in ('suitable', 'cold')},
        'start': {}, 'advance_day': {}, 'finish': {}})


def count(day, tray):
    if not tray['water'] or not tray['oxygen']:
        return 0
    return ([0, 0, 0, 1, 1, 2] if tray['temperature'] == 'cold' else [0, 0, 2, 5, 8, 9])[day]


def reduce(state, action):
    data, kind, params = state['data'], action['type'], action['params']
    def reject(code):
        return result(state, False, code)
    def row():
        return {'day': data['day'], 'control_count': count(data['day'], data['control']),
                'test_count': count(data['day'], data['test'])}
    if kind == 'configure_tray':
        if data['started']:
            return reject('CONDITIONS_LOCKED')
        data[params['tray']] = {key: params[key] for key in ('water', 'temperature', 'oxygen')}
    elif kind == 'start':
        if data['started']:
            return reject('ALREADY_STARTED')
        if data['control'] != standard():
            return reject('INVALID_CONTROL')
        if sum(data['control'][key] != data['test'][key] for key in standard()) != 1:
            return reject('ONE_VARIABLE_ONLY')
        data['started'], data['day'] = True, 0
        data['history'] = [row()]
    else:
        if not data['started']:
            return reject('NOT_STARTED')
        if kind == 'advance_day':
            if data['day'] >= 5:
                return reject('DAY_LIMIT')
            data['day'] += 1
            data['history'].append(row())
        else:
            if data['day'] < 5:
                return reject('NOT_ENOUGH_DAYS')
            state['status'] = 'completed'
            return result(state, True, 'COMPLETED')
    return result(state)
