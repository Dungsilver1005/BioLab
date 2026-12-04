import { createExhibit, put } from './scene-builder.js';
import { createAquaticPlant, createBeaker, createLamp, createConditionsPanel, createRecordBoard } from '../assets/biology-models.js';
export function createExperimentScene() {
  const s = createExhibit('photosynthesis-light');
  put(s, 'water-vessel', createBeaker, [0, 0, 0], { scale: 1.4 });
  put(s, 'aquatic-plant', createAquaticPlant, [0, .2, 0], { containedIn: 'water-vessel', caption: 'Cây thủy sinh · bình nước', captionAt: [0, .2, 1.45] });
  put(s, 'light-source', createLamp, [-2.35, 0, -.1], { caption: 'Đèn · ánh sáng' });
  put(s, 'co2-control', createConditionsPanel, [2, 0, -.3], { caption: 'Điều chỉnh CO₂', sourceIds: ['co2'] });
  put(s, 'trial-record', createRecordBoard, [1.8, 0, 1.4], { caption: 'Bảng lần thử', captionAt: [1.8, .2, 2.15] });
  return s;
}
