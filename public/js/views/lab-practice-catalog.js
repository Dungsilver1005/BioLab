// Lightweight opt-in registry. No Three.js or practice modules on the 2D path.
const catalog = Object.freeze({
  'onion-epidermis': Object.freeze({ version: 1, load: () => import('../simulation3d/views/onion-practice-view.js') }),
  'protist-observation': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/protist-practice.js') }),
  'cell-comparison': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/cell-comparison-practice.js') }),
  'photosynthesis-light': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/photosynthesis-practice.js') }),
  'seed-germination': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/germination-practice.js') }),
  'stem-water-transport': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/water-transport-practice.js') }),
  'starch-digestion': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/digestion-practice.js') }),
  'lung-ventilation': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/ventilation-practice.js') }),
  'dna-complement': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/dna-practice.js') }),
  'mitosis-model': Object.freeze({ version: 1, load: () => import('../simulation3d/experiments/mitosis-practice.js') }),
});
export function getLabPractice(record) {
  return record && Object.hasOwn(catalog, record.id) && catalog[record.id].version === record.version ? catalog[record.id] : null;
}
