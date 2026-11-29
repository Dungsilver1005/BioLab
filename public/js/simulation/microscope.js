import { actionShape, result } from './common.js';

const pairs = [['forceps', 'onion'], ['onion_sample', 'slide'], ['dropper', 'slide'], ['coverslip', 'slide'], ['prepared_slide', 'microscope']];
const objectives = [4, 10, 40];
export const microscope = {
  initial: () => ({ step: 0, objective: null, focused: false }),
  validate: (action) => actionShape(action, {
    use_tool: { tool: (x) => pairs.some(([tool]) => tool === x), target: (x) => ['onion', 'slide', 'microscope'].includes(x) },
    set_objective: { x: (x) => Number.isInteger(x) && objectives.includes(x) },
    focus: { mode: (x) => ['coarse', 'fine'].includes(x) },
    observe: {},
  }),
  reduce(state, action) {
    const data = state.data;
    const reject = (code) => result(state, false, code);
    if (action.type === 'use_tool') {
      const pair = pairs[data.step];
      if (!pair || action.params.tool !== pair[0] || action.params.target !== pair[1]) return reject('WRONG_TOOL_TARGET');
      data.step++;
      if (data.step === 5) data.objective = 4;
    } else {
      if (data.step < 5) return reject('NOT_MOUNTED');
      if (action.type === 'set_objective') {
        const x = action.params.x;
        if (x > data.objective) {
          if (!data.focused) return reject('FOCUS_FIRST');
          if (objectives.indexOf(x) > objectives.indexOf(data.objective) + 1) return reject('START_LOW');
        }
        if (x !== data.objective) { data.objective = x; data.focused = false; }
      } else if (action.type === 'focus') {
        if (action.params.mode === 'coarse' && data.objective !== 4) return reject('USE_FINE_FOCUS');
        data.focused = true;
      } else {
        if (!data.focused) return reject('FOCUS_FIRST');
        state.status = 'completed';
        return result(state, true, 'COMPLETED');
      }
    }
    return result(state);
  },
};
