import { microscope } from './microscope.js';
import { photosynthesis } from './photosynthesis.js';
import { germination } from './germination.js';
import { clone, fail } from './common.js';
export { clone, fail, exact, actionShape, result } from './common.js';

// Domain registry: no DOM, HTTP, clock or score belongs in a reducer.
const registry = new Map();
export function registerExperiment(id, version, module) {
  if (typeof id !== 'string' || !id || !Number.isInteger(version) || version < 1
    || !module || !['initial', 'validate', 'reduce'].every((key) => typeof module[key] === 'function')) fail('UNSUPPORTED_EXPERIMENT');
  const key = `${id}@${version}`;
  if (registry.has(key)) fail('UNSUPPORTED_EXPERIMENT');
  registry.set(key, module);
}
function lookup(id, version) {
  const module = typeof id === 'string' && Number.isInteger(version) && registry.get(`${id}@${version}`);
  if (!module) fail('UNSUPPORTED_EXPERIMENT');
  return module;
}
export function initialState(experimentId, version = 1) {
  return { experiment_id: experimentId, version, status: 'active', data: clone(lookup(experimentId, version).initial()) };
}
export function reduce(state, action) {
  const module = lookup(state?.experiment_id, state?.version);
  module.validate(action); // Validation precedes the completed guard.
  const copy = clone(state);
  if (state.status === 'completed') return { accepted: false, feedback_code: 'ALREADY_COMPLETED', state: copy };
  const result = module.reduce(copy, clone(action));
  return clone(result);
}
registerExperiment('onion-epidermis', 1, microscope);
registerExperiment('photosynthesis-light', 1, photosynthesis);
registerExperiment('seed-germination', 1, germination);
