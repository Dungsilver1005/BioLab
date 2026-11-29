import { actionShape, result } from './common.js';

// Two specimen labs share microscope mechanics, with distinct biological samples.
export function specimenModule(samples) {
  const tools = [...samples.map((s) => `${s}_sample`), 'water', 'coverslip', 'prepared_slide'];
  return {
    initial: () => ({ sample: null, covered: false, mounted: false, objective: 10, focused: false, observed: [], step: 0 }),
    validate: (action) => actionShape(action, {
      use_tool: { tool: (x) => tools.includes(x), target: (x) => ['slide', 'microscope'].includes(x) },
      set_objective: { x: (x) => Number.isInteger(x) && [10, 40].includes(x) },
      focus: { mode: (x) => ['coarse', 'fine'].includes(x) }, observe: {}, finish: {},
    }),
    reduce(state, action) {
      const d = state.data, p = action.params;
      const reject = (code) => result(state, false, code);
      if (action.type === 'use_tool') {
        if (p.target === 'slide' && samples.some((s) => `${s}_sample` === p.tool)) {
          Object.assign(d, { sample: p.tool.slice(0, -7), covered: false, mounted: false, objective: 10, focused: false, step: 1 });
        } else if (p.tool === 'water' && p.target === 'slide') return reject('WRONG_SAMPLE');
        else if (p.tool === 'coverslip' && p.target === 'slide') {
          if (!d.sample) return reject('SAMPLE_FIRST');
          d.covered = true; d.step = 2;
        } else if (p.tool === 'prepared_slide' && p.target === 'microscope') {
          if (!d.covered) return reject('COVER_FIRST');
          d.mounted = true; d.step = 3;
        } else return reject('WRONG_TOOL_TARGET');
      } else if (action.type === 'finish') {
        if (!samples.every((s) => d.observed.includes(s))) return reject('COMPARE_FIRST');
        d.step = 7; state.status = 'completed'; return result(state, true, 'COMPLETED');
      } else {
        if (!d.mounted) return reject('NOT_MOUNTED');
        if (action.type === 'set_objective') {
          if (p.x > d.objective && !d.focused) return reject('FOCUS_FIRST');
          if (p.x !== d.objective) { d.objective = p.x; d.focused = false; }
        } else if (action.type === 'focus') {
          if (p.mode === 'coarse' && d.objective === 40) return reject('USE_FINE_FOCUS');
          d.focused = true;
        } else {
          if (!d.focused) return reject('FOCUS_FIRST');
          if (d.objective !== 40) return reject('HIGH_POWER');
          if (!d.observed.includes(d.sample)) d.observed.push(d.sample);
          d.step = 4 + d.observed.length;
        }
      }
      return result(state);
    },
  };
}
