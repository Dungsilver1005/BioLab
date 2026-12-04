import { LAB_PREVIEW_CATALOG } from '../../views/lab-preview-catalog.js';
// Lightweight catalog: importing this module never imports Three or any scene.
const entry = (label, inventory, load) => Object.freeze({ label, inventory, load });
export const EXPERIMENT_3D_REGISTRY = Object.freeze({
  'onion-epidermis': entry('Biểu bì hành', LAB_PREVIEW_CATALOG['onion-epidermis'], () => import('./onion-workbench.js')),
  'photosynthesis-light': entry('Ánh sáng và quang hợp', LAB_PREVIEW_CATALOG['photosynthesis-light'], () => import('./photosynthesis-scene.js')),
  'seed-germination': entry('Điều kiện nảy mầm', LAB_PREVIEW_CATALOG['seed-germination'], () => import('./germination-scene.js')),
  'protist-observation': entry('Nguyên sinh vật', LAB_PREVIEW_CATALOG['protist-observation'], () => import('./protist-scene.js')),
  'cell-comparison': entry('So sánh tế bào', LAB_PREVIEW_CATALOG['cell-comparison'], () => import('./cell-comparison-scene.js')),
  'stem-water-transport': entry('Vận chuyển nước', LAB_PREVIEW_CATALOG['stem-water-transport'], () => import('./water-transport-scene.js')),
  'starch-digestion': entry('Tiêu hóa tinh bột', LAB_PREVIEW_CATALOG['starch-digestion'], () => import('./digestion-scene.js')),
  'lung-ventilation': entry('Mô hình thông khí', LAB_PREVIEW_CATALOG['lung-ventilation'], () => import('./ventilation-scene.js')),
  'mitosis-model': entry('Nguyên phân', LAB_PREVIEW_CATALOG['mitosis-model'], () => import('./mitosis-scene.js')),
  'dna-complement': entry('DNA bổ sung', LAB_PREVIEW_CATALOG['dna-complement'], () => import('./dna-scene.js')),
});

export const supportsExperiment3d = (slug) => Object.hasOwn(EXPERIMENT_3D_REGISTRY, slug);
export async function loadExperiment3d(slug) {
  if (!supportsExperiment3d(slug)) throw new Error('UNSUPPORTED_EXPERIMENT');
  const module = await EXPERIMENT_3D_REGISTRY[slug].load();
  return module.createExperimentScene ?? module.createOnionWorkbench;
}
