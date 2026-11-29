import { microscope } from './microscope.js';
import { photosynthesis } from './photosynthesis.js';
import { germination } from './germination.js';
import { clone, fail } from './common.js';
import { specimenModule } from './specimen.js';
import { waterTransport } from './water-transport.js';
import { digestion } from './digestion.js';
import { ventilation } from './ventilation.js';
import { mitosis } from './mitosis.js';
import { dna } from './dna.js';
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
registerExperiment('protist-observation', 1, specimenModule(['euglena', 'paramecium']));
registerExperiment('cell-comparison', 1, specimenModule(['leaf', 'animal']));
registerExperiment('stem-water-transport', 1, waterTransport);
registerExperiment('starch-digestion', 1, digestion);
registerExperiment('lung-ventilation', 1, ventilation);
registerExperiment('mitosis-model', 1, mitosis);
registerExperiment('dna-complement', 1, dna);
