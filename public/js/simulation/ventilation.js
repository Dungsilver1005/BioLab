import { actionShape, result } from './common.js';
const parts = ['tube','balloons','membrane'];
export const ventilation = {
  initial: () => ({ parts: [], sealed: false, diaphragm: 'rest', air: 'rest', observed: [], step: 0 }),
  validate: (action) => actionShape(action, { use_tool: { tool: (x) => parts.includes(x), target: (x) => x === 'chamber' }, set_seal: { sealed: (x) => typeof x === 'boolean' }, move_diaphragm: { direction: (x) => ['down','up'].includes(x) }, finish: {} }),
  reduce(state,action) {
    const d = state.data, p = action.params;
    if (action.type === 'use_tool') {
      if (!d.parts.includes(p.tool)) d.parts.push(p.tool);
      d.step = d.parts.length;
    } else if (action.type === 'set_seal') {
      d.sealed = p.sealed; d.diaphragm = 'rest'; d.air = 'rest';
    } else if (action.type === 'move_diaphragm') {
      if (d.parts.length !== 3) return result(state,false,'ASSEMBLE_FIRST');
      d.diaphragm = p.direction;
      if (!d.sealed) { d.air = 'still'; return result(state,true,'AIR_LEAK'); }
      d.air = p.direction === 'down' ? 'in' : 'out';
      if (!d.observed.includes(p.direction)) d.observed.push(p.direction);
      d.step = 4;
    } else {
      if (d.observed.length !== 2) return result(state,false,'OBSERVE_FIRST');
      d.step = 5; state.status = 'completed'; return result(state,true,'COMPLETED');
    }
    return result(state);
  },
};
