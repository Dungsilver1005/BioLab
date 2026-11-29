import { actionShape, result } from './common.js';

const standard = () => ({ water: true, temperature: 'suitable', oxygen: true });
function count(day, tray) {
  if (!tray.water || !tray.oxygen) return 0;
  return (tray.temperature === 'cold' ? [0, 0, 0, 1, 1, 2] : [0, 0, 2, 5, 8, 9])[day];
}
export const germination = {
  initial: () => ({ control: standard(), test: { ...standard(), water: false }, started: false, day: 0, history: [] }),
  validate: (action) => actionShape(action, {
    configure_tray: { tray: (x) => ['control', 'test'].includes(x), water: (x) => typeof x === 'boolean', temperature: (x) => ['suitable', 'cold'].includes(x), oxygen: (x) => typeof x === 'boolean' },
    start: {}, advance_day: {}, finish: {},
  }),
  reduce(state, action) {
    const data = state.data;
    const reject = (code) => result(state, false, code);
    const row = () => ({ day: data.day, control_count: count(data.day, data.control), test_count: count(data.day, data.test) });
    if (action.type === 'configure_tray') {
      if (data.started) return reject('CONDITIONS_LOCKED');
      const { tray, water, temperature, oxygen } = action.params;
      data[tray] = { water, temperature, oxygen };
    } else if (action.type === 'start') {
      if (data.started) return reject('ALREADY_STARTED');
      if (!data.control.water || data.control.temperature !== 'suitable' || !data.control.oxygen) return reject('INVALID_CONTROL');
      if (Object.keys(standard()).filter((key) => data.control[key] !== data.test[key]).length !== 1) return reject('ONE_VARIABLE_ONLY');
      data.started = true; data.day = 0; data.history = [row()];
    } else {
      if (!data.started) return reject('NOT_STARTED');
      if (action.type === 'advance_day') {
        if (data.day >= 5) return reject('DAY_LIMIT');
        data.day++; data.history.push(row());
      } else {
        if (data.day < 5) return reject('NOT_ENOUGH_DAYS');
        state.status = 'completed';
        return result(state, true, 'COMPLETED');
      }
    }
    return result(state);
  },
};
