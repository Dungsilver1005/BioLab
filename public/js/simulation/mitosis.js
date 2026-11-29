import { actionShape, result } from './common.js';
const chromosomes = ['chromosome_1','chromosome_2','chromosome_3','chromosome_4'];
export const mitosis = {
  initial: () => ({ duplicated:false,aligned:[],spindle:false,separated:false,daughter_cells:0,step:0 }),
  validate: (action) => actionShape(action, { duplicate:{}, use_tool:{ tool:(x)=>[...chromosomes,'spindle'].includes(x),target:(x)=>['equator','cell'].includes(x) },separate:{},divide:{} }),
  reduce(state,action) {
    const d=state.data,p=action.params;
    const reject=(code)=>result(state,false,code);
    if (action.type==='duplicate') {
      if (d.duplicated) return reject('ALREADY_SET');
      d.duplicated=true;d.step=1;
    } else if (action.type==='use_tool') {
      if ((p.tool==='spindle' && p.target!=='cell') || (chromosomes.includes(p.tool) && p.target!=='equator')) return reject('WRONG_TOOL_TARGET');
      if (!d.duplicated) return reject('DUPLICATE_FIRST');
      if (d.separated) return reject('LOCKED');
      if (p.tool==='spindle') d.spindle=true;
      else { const n=Number(p.tool.slice(-1)); if (!d.aligned.includes(n)) d.aligned.push(n); }
      d.step=2;
    } else if (action.type==='separate') {
      if (!d.duplicated) return reject('DUPLICATE_FIRST');
      if (d.separated) return reject('ALREADY_SET');
      if (d.aligned.length!==4) return reject('ALIGN_FIRST');
      if (!d.spindle) return reject('SPINDLE_FIRST');
      d.separated=true;d.step=4;
    } else {
      if (!d.separated) return reject('SEPARATE_FIRST');
      d.daughter_cells=2;d.step=5;state.status='completed';return result(state,true,'COMPLETED');
    }
    return result(state);
  },
};
