from . import action_shape,result

COMPLEMENTS={'A':'T','T':'A','G':'C','C':'G'}


def initial():
    return dict(template=['A','T','G','C','C','A'],pairs=[None]*6,step=0)


def validate(action):
    action_shape(action,{'use_tool':{'tool':lambda x:x in ['A','T','G','C'],
        'target':lambda x:x in [f'position_{i}' for i in range(1,7)]},'finish':{}})


def reduce(state,action):
    d,p=state['data'],action['params']
    if action['type']=='use_tool':
        i=int(p['target'][-1])-1
        if p['tool']!=COMPLEMENTS[d['template'][i]]:return result(state,False,'WRONG_BASE')
        d['pairs'][i]=p['tool'];d['step']=min(4,sum(base is not None for base in d['pairs']))
    else:
        if any(base!=COMPLEMENTS[d['template'][i]] for i,base in enumerate(d['pairs'])):return result(state,False,'BUILD_FIRST')
        d['step']=5;state['status']='completed'
        return result(state,True,'COMPLETED')
    return result(state)
