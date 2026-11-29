from . import action_shape, result


def initial():
    return dict(parts=[],sealed=False,diaphragm='rest',air='rest',observed=[],step=0)


def validate(action):
    action_shape(action, {'use_tool':{'tool':lambda x:x in ['tube','balloons','membrane'],'target':lambda x:x=='chamber'},
        'set_seal':{'sealed':lambda x:type(x) is bool},'move_diaphragm':{'direction':lambda x:x in ['down','up']},'finish':{}})


def reduce(state,action):
    d,p=state['data'],action['params']
    if action['type']=='use_tool':
        if p['tool'] not in d['parts']: d['parts'].append(p['tool'])
        d['step']=len(d['parts'])
    elif action['type']=='set_seal':
        d.update(sealed=p['sealed'],diaphragm='rest',air='rest')
    elif action['type']=='move_diaphragm':
        if len(d['parts'])!=3: return result(state,False,'ASSEMBLE_FIRST')
        d['diaphragm']=p['direction']
        if not d['sealed']:
            d['air']='still'
            return result(state,True,'AIR_LEAK')
        d['air']='in' if p['direction']=='down' else 'out'
        if p['direction'] not in d['observed']: d['observed'].append(p['direction'])
        d['step']=4
    else:
        if len(d['observed'])!=2: return result(state,False,'OBSERVE_FIRST')
        d['step'],state['status']=5,'completed'
        return result(state,True,'COMPLETED')
    return result(state)
