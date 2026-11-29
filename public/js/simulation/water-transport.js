import { actionShape, result } from './common.js';

export const waterTransport = {
  initial: () => ({ cups: { control: { stem: false, dye: 'clear' }, test: { stem: false, dye: 'clear' } }, started: false, elapsed: 0, observed: [], step: 0 }),
  validate: (action) => actionShape(action, { use_tool: { tool: (x) => ['celery', 'dye_red', 'dye_blue', 'scissors'].includes(x), target: (x) => ['control', 'test'].includes(x) }, start: {}, advance_time: {}, finish: {} }),
  reduce(state, action) {
    const d = state.data, p = action.params;
    const reject = (code) => result(state, false, code);
    if (action.type === 'use_tool') {
      if (p.tool === 'scissors') {
        if (!d.started) return reject('START_FIRST');
        if (d.elapsed < 2) return reject('WAIT_FIRST');
        if (!d.observed.includes(p.target)) d.observed.push(p.target);
        d.step = 4;
      } else {
        if (d.started) return reject('LOCKED');
        if (p.tool === 'celery') d.cups[p.target].stem = true;
        else d.cups[p.target].dye = p.tool === 'dye_red' ? 'red' : 'blue';
        d.step = 1;
      }
    } else if (action.type === 'start') {
      if (d.started) return reject('LOCKED');
      if (!d.cups.control.stem || !d.cups.test.stem || d.cups.control.dye !== 'clear' || d.cups.test.dye === 'clear') return reject('CONTROL_REQUIRED');
      d.started = true; d.step = 2;
    } else if (action.type === 'advance_time') {
      if (!d.started) return reject('START_FIRST');
      if (d.elapsed >= 2) return reject('TIME_LIMIT');
      d.elapsed++; d.step = 2 + d.elapsed;
    } else {
      if (d.observed.length !== 2) return reject('OBSERVE_FIRST');
      d.step = 5; state.status = 'completed'; return result(state, true, 'COMPLETED');
    }
    return result(state);
  },
};
