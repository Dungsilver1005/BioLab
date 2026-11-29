from . import action_shape,result

CHROMOSOMES=['chromosome_1','chromosome_2','chromosome_3','chromosome_4']


def initial():
    return dict(duplicated=False,aligned=[],spindle=False,separated=False,daughter_cells=0,step=0)


def validate(action):
    action_shape(action,{'duplicate':{},'use_tool':{'tool':lambda x:x in CHROMOSOMES+['spindle'],
        'target':lambda x:x in ['equator','cell']},'separate':{},'divide':{}})


def reduce(state,action):
    d,p=state['data'],action['params']
    def reject(code):return result(state,False,code)
    if action['type']=='duplicate':
        if d['duplicated']:return reject('ALREADY_SET')
        d.update(duplicated=True,step=1)
    elif action['type']=='use_tool':
        if ((p['tool']=='spindle' and p['target']!='cell')
                or (p['tool'] in CHROMOSOMES and p['target']!='equator')):return reject('WRONG_TOOL_TARGET')
        if not d['duplicated']:return reject('DUPLICATE_FIRST')
        if d['separated']:return reject('LOCKED')
        if p['tool']=='spindle':d['spindle']=True
        else:
            n=int(p['tool'][-1])
            if n not in d['aligned']:d['aligned'].append(n)
        d['step']=2
    elif action['type']=='separate':
        if not d['duplicated']:return reject('DUPLICATE_FIRST')
        if d['separated']:return reject('ALREADY_SET')
        if len(d['aligned'])!=4:return reject('ALIGN_FIRST')
        if not d['spindle']:return reject('SPINDLE_FIRST')
        d.update(separated=True,step=4)
    else:
        if not d['separated']:return reject('SEPARATE_FIRST')
        d.update(daughter_cells=2,step=5);state['status']='completed'
        return result(state,True,'COMPLETED')
    return result(state)
