import { actionShape, result } from './common.js';

export const digestion = {
  initial: () => ({ tubes: { control: { starch: false, additive: null, iodine: false, color: null }, test: { starch: false, additive: null, iodine: false, color: null } }, temperature: 'warm', incubated: false, step: 0 }),
  validate: (action) => actionShape(action, { use_tool: { tool: (x) => ['starch','amylase','water','iodine'].includes(x), target: (x) => ['control','test'].includes(x) }, set_temperature: { value: (x) => ['cold','warm','boiled'].includes(x) }, incubate: {}, finish: {} }),
  reduce(state, action) {
    const d = state.data, p = action.params;
    const reject = (code) => result(state,false,code);
    if (action.type === 'use_tool') {
      const t = d.tubes[p.target];
      if (p.tool === 'iodine') {
        if (!d.incubated) return reject('INCUBATE_FIRST');
        if (t.iodine) return reject('TESTED');
        t.iodine = true; t.color = t.additive === 'amylase' && d.temperature === 'warm' ? 'amber' : 'blue_black'; d.step = 5;
      } else {
        if (d.incubated) return reject('LOCKED');
        if (p.tool === 'starch') { t.starch = true; d.step = 1; }
        else { if (!t.starch) return reject('STARCH_FIRST'); t.additive = p.tool; d.step = 2; }
      }
    } else if (action.type === 'set_temperature') {
      if (d.incubated) return reject('LOCKED');
      d.temperature = p.value;
    } else if (action.type === 'incubate') {
      if (d.incubated) return reject('LOCKED');
      if (!d.tubes.control.starch || !d.tubes.test.starch || d.tubes.control.additive !== 'water' || d.tubes.test.additive !== 'amylase') return reject('PAIR_REQUIRED');
      d.incubated = true; d.step = 4;
    } else {
      if (!d.tubes.control.iodine || !d.tubes.test.iodine) return reject('OBSERVE_FIRST');
      d.step = 6; state.status = 'completed'; return result(state,true,'COMPLETED');
    }
    return result(state);
  },
};
