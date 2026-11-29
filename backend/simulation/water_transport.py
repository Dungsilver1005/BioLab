from . import action_shape, result


def initial():
    return dict(cups={name: dict(stem=False, dye='clear') for name in ['control', 'test']},
                started=False, elapsed=0, observed=[], step=0)


def validate(action):
    action_shape(action, {'use_tool': {'tool': lambda x: x in ['celery', 'dye_red', 'dye_blue', 'scissors'],
        'target': lambda x: x in ['control', 'test']}, 'start': {}, 'advance_time': {}, 'finish': {}})


def reduce(state, action):
    d, p = state['data'], action['params']
    def reject(code): return result(state, False, code)
    if action['type'] == 'use_tool':
        if p['tool'] == 'scissors':
            if not d['started']: return reject('START_FIRST')
            if d['elapsed'] < 2: return reject('WAIT_FIRST')
            if p['target'] not in d['observed']: d['observed'].append(p['target'])
            d['step'] = 4
        else:
            if d['started']: return reject('LOCKED')
            if p['tool'] == 'celery': d['cups'][p['target']]['stem'] = True
            else: d['cups'][p['target']]['dye'] = 'red' if p['tool'] == 'dye_red' else 'blue'
            d['step'] = 1
    elif action['type'] == 'start':
        if d['started']: return reject('LOCKED')
        if (not d['cups']['control']['stem'] or not d['cups']['test']['stem']
                or d['cups']['control']['dye'] != 'clear' or d['cups']['test']['dye'] == 'clear'):
            return reject('CONTROL_REQUIRED')
        d.update(started=True, step=2)
    elif action['type'] == 'advance_time':
        if not d['started']: return reject('START_FIRST')
        if d['elapsed'] >= 2: return reject('TIME_LIMIT')
        d['elapsed'] += 1
        d['step'] = 2 + d['elapsed']
    else:
        if len(d['observed']) != 2: return reject('OBSERVE_FIRST')
        d['step'], state['status'] = 5, 'completed'
        return result(state, True, 'COMPLETED')
    return result(state)
