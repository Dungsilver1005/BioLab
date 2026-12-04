import { createExhibit, put, label } from './scene-builder.js';
import { createLeafCell, createAnimalCell } from '../assets/biology-models.js';
import { createMicroscope, createGlassSlide, createCoverSlip, createDropper } from '../assets/lab-tools.js';
export function createExperimentScene() {
  const s = createExhibit('cell-comparison', { camera: [7, 7, 10] });
  put(s, 'microscope', createMicroscope, [-2.4, 0, -1], { scale: .7 });
  put(s, 'slide', createGlassSlide, [-.4, 0, -1.3]);
  put(s, 'coverslip', createCoverSlip, [1.1, 0, -1.3]);
  put(s, 'water', createDropper, [2.6, 0, -1.1], { scale: .65 });
  put(s, 'leaf-sample', createLeafCell, [-1.45, .1, .75], { caption: 'Tế bào lá · thành, lục lạp', captionAt: [-1.45, .25, 1.9] });
  put(s, 'animal-sample', createAnimalCell, [1.45, .1, .75], { caption: 'Tế bào động vật · màng, nhân', captionAt: [1.45, .25, 1.9] });
  label(s, 'Cấu trúc phóng đại · màu minh họa', [.5, .65, -1.9], 2.6);
  return s;
}
