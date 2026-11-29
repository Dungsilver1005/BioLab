import { actionShape, result } from './common.js';

const indices = { 0: 0, 25: 40, 50: 70, 75: 90, 100: 100 };
const level = (value) => Number.isInteger(value) && [0, 25, 50, 75, 100].includes(value);
export const photosynthesis = {
  initial: () => ({ light: 50, co2: 100, trials: [] }),
  validate: (action) => actionShape(action, { set_light: { level }, set_co2: { level }, run_trial: {}, finish: {} }),
  reduce(state, action) {
    const data = state.data;
    if (action.type === 'set_light') data.light = action.params.level;
    else if (action.type === 'set_co2') data.co2 = action.params.level;
    else if (action.type === 'run_trial') {
      if (data.trials.length >= 10) return result(state, false, 'TRIAL_LIMIT');
      data.trials.push({ light: data.light, co2: data.co2, rate_index: Math.min(indices[data.light], indices[data.co2]) });
    } else {
      if (![0, 50, 100].every((light) => data.trials.some((trial) => trial.light === light && trial.co2 === 100))) return result(state, false, 'INSUFFICIENT_TRIALS');
      state.status = 'completed';
      return result(state, true, 'COMPLETED');
    }
    return result(state);
  },
};
