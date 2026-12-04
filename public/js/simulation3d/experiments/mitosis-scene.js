import { createExhibit, put } from './scene-builder.js';
import { createMitosisCell } from '../assets/biology-models.js';
export function createExperimentScene() {
  const s = createExhibit('mitosis-model', { kind: 'structure', camera: [7, 8, 10] });
  put(s, 'metaphase-cell', () => createMitosisCell(false), [0, .12, -1.45], { caption: 'Kỳ giữa · 4 NST kép', captionAt: [0, .4, -2.7] });
  for (const [id, x] of [['left-daughter', -1.65], ['right-daughter', 1.65]]) put(s, id, () => createMitosisCell(true), [x, .12, 1.1], { scale: .85, caption: 'Tế bào con · 4 NST đơn', captionAt: [x, .4, 2.3] });
  return s;
}
