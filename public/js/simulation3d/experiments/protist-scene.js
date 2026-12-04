import { createExhibit, put, label } from './scene-builder.js';
import { createEuglena, createParamecium } from '../assets/biology-models.js';
import { createMicroscope, createGlassSlide, createCoverSlip, createDropper } from '../assets/lab-tools.js';
export function createExperimentScene() {
  const s = createExhibit('protist-observation');
  put(s, 'microscope', createMicroscope, [-2.3, 0, -.7], { scale: .85 });
  put(s, 'slide', createGlassSlide, [0, 0, -1.1]);
  put(s, 'coverslip', createCoverSlip, [1.35, 0, -1.1]);
  put(s, 'water', createDropper, [2.4, 0, -.7]);
  put(s, 'euglena-sample', createEuglena, [-1.1, .15, 1.2], { scale: .75, caption: 'Trùng roi xanh · roi', captionAt: [-1.1, .25, 2.15] });
  put(s, 'paramecium-sample', createParamecium, [1.25, .15, .8], { scale: .8, caption: 'Trùng giày · lông bơi', captionAt: [1.25, .25, 2.15] });
  label(s, 'Mẫu phóng đại · sơ đồ cấu trúc', [.5, .6, -1.8], 2.5);
  return s;
}
