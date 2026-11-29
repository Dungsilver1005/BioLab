from . import action_shape, result


def initial():
    return dict(tubes={t:dict(starch=False,additive=None,iodine=False,color=None) for t in ['control','test']},
                temperature='warm',incubated=False,step=0)


def validate(action):
    action_shape(action, {'use_tool': {'tool':lambda x:x in ['starch','amylase','water','iodine'],
        'target':lambda x:x in ['control','test']}, 'set_temperature':{'value':lambda x:x in ['cold','warm','boiled']},
        'incubate':{},'finish':{}})


def reduce(state,action):
    d,p=state['data'],action['params']
    def reject(code): return result(state,False,code)
    if action['type']=='use_tool':
        t=d['tubes'][p['target']]
        if p['tool']=='iodine':
            if not d['incubated']: return reject('INCUBATE_FIRST')
            if t['iodine']: return reject('TESTED')
            t['iodine']=True
            t['color']='amber' if t['additive']=='amylase' and d['temperature']=='warm' else 'blue_black'
            d['step']=5
        else:
            if d['incubated']: return reject('LOCKED')
            if p['tool']=='starch': t['starch'],d['step']=True,1
            else:
                if not t['starch']: return reject('STARCH_FIRST')
                t['additive'],d['step']=p['tool'],2
    elif action['type']=='set_temperature':
        if d['incubated']: return reject('LOCKED')
        d['temperature']=p['value']
    elif action['type']=='incubate':
        if d['incubated']: return reject('LOCKED')
        if (not d['tubes']['control']['starch'] or not d['tubes']['test']['starch']
                or d['tubes']['control']['additive']!='water' or d['tubes']['test']['additive']!='amylase'):
            return reject('PAIR_REQUIRED')
        d.update(incubated=True,step=4)
    else:
        if not d['tubes']['control']['iodine'] or not d['tubes']['test']['iodine']: return reject('OBSERVE_FIRST')
        d['step'],state['status']=6,'completed'
        return result(state,True,'COMPLETED')
    return result(state)
