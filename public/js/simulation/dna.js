import { actionShape,result } from './common.js';
const complements={ A:'T',T:'A',G:'C',C:'G' };
export const dna = {
  initial:()=>({ template:['A','T','G','C','C','A'],pairs:[null,null,null,null,null,null],step:0 }),
  validate:(action)=>actionShape(action,{ use_tool:{ tool:(x)=>['A','T','G','C'].includes(x),target:(x)=>['position_1','position_2','position_3','position_4','position_5','position_6'].includes(x) },finish:{} }),
  reduce(state,action) {
    const d=state.data,p=action.params;
    if (action.type==='use_tool') {
      const i=Number(p.target.slice(-1))-1;
      if (p.tool!==complements[d.template[i]]) return result(state,false,'WRONG_BASE');
      d.pairs[i]=p.tool;d.step=Math.min(4,d.pairs.filter(Boolean).length);
    } else {
      if (!d.pairs.every((base,i)=>base===complements[d.template[i]])) return result(state,false,'BUILD_FIRST');
      d.step=5;state.status='completed';return result(state,true,'COMPLETED');
    }
    return result(state);
  },
};
