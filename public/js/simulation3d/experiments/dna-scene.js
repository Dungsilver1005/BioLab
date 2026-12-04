import { createExhibit, put, label } from './scene-builder.js';
import { createDnaHelix } from '../assets/biology-models.js';
export function createExperimentScene() {
  const s = createExhibit('dna-complement', { kind: 'structure', camera: [7, 7, 11], target: [0, 1.1, 0] });
  put(s, 'dna-six-pairs', createDnaHelix, [0, .1, 0]);
  label(s, '5′–A T G C C A–3′', [-1.5, 3.55, 0], 2.1);
  label(s, '3′–T A C G G T–5′', [1.5, 3.1, 0], 2.1);
  label(s, 'A–T: 2 · G–C: 3 liên kết hydro', [0, .2, 2.1], 3);
  return s;
}
