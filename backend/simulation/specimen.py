from . import action_shape, int_enum, result


class SpecimenModule:
    def __init__(self, samples):
        self.samples = samples
        self.tools = [s + '_sample' for s in samples] + ['water', 'coverslip', 'prepared_slide']

    def initial(self):
        return dict(sample=None, covered=False, mounted=False, objective=10,
                    focused=False, observed=[], step=0)

    def validate(self, action):
        action_shape(action, {
            'use_tool': {'tool': lambda x: x in self.tools, 'target': lambda x: x in ['slide', 'microscope']},
            'set_objective': {'x': int_enum([10, 40])},
            'focus': {'mode': lambda x: x in ['coarse', 'fine']}, 'observe': {}, 'finish': {}})

    def reduce(self, state, action):
        d, p = state['data'], action['params']
        def reject(code):
            return result(state, False, code)
        if action['type'] == 'use_tool':
            if p['target'] == 'slide' and p['tool'] in [s + '_sample' for s in self.samples]:
                d.update(sample=p['tool'][:-7], covered=False, mounted=False, objective=10, focused=False, step=1)
            elif p['tool'] == 'water' and p['target'] == 'slide':
                return reject('WRONG_SAMPLE')
            elif p['tool'] == 'coverslip' and p['target'] == 'slide':
                if not d['sample']:
                    return reject('SAMPLE_FIRST')
                d.update(covered=True, step=2)
            elif p['tool'] == 'prepared_slide' and p['target'] == 'microscope':
                if not d['covered']:
                    return reject('COVER_FIRST')
                d.update(mounted=True, step=3)
            else:
                return reject('WRONG_TOOL_TARGET')
        elif action['type'] == 'finish':
            if not all(s in d['observed'] for s in self.samples):
                return reject('COMPARE_FIRST')
            d['step'], state['status'] = 7, 'completed'
            return result(state, True, 'COMPLETED')
        else:
            if not d['mounted']:
                return reject('NOT_MOUNTED')
            if action['type'] == 'set_objective':
                if p['x'] > d['objective'] and not d['focused']:
                    return reject('FOCUS_FIRST')
                if p['x'] != d['objective']:
                    d.update(objective=p['x'], focused=False)
            elif action['type'] == 'focus':
                if p['mode'] == 'coarse' and d['objective'] == 40:
                    return reject('USE_FINE_FOCUS')
                d['focused'] = True
            else:
                if not d['focused']:
                    return reject('FOCUS_FIRST')
                if d['objective'] != 40:
                    return reject('HIGH_POWER')
                if d['sample'] not in d['observed']:
                    d['observed'].append(d['sample'])
                d['step'] = 4 + len(d['observed'])
        return result(state)
