import { createExhibit, put } from './scene-builder.js';
import { createSeedTray, createConditionsPanel, createRecordBoard } from '../assets/biology-models.js';
import { createDropper } from '../assets/lab-tools.js';
export function createExperimentScene() {
  const s = createExhibit('seed-germination', { kind: 'trays', camera: [6, 8, 8] });
  put(s, 'control-tray', () => createSeedTray(true), [-1.65, 0, -.1], { caption: 'Đối chứng · 10 hạt', captionAt: [-1.65, .2, 1.05], sourceIds: ['control'] });
  put(s, 'test-tray', () => createSeedTray(false), [1.65, 0, -.1], { caption: 'Thử nghiệm · 10 hạt', captionAt: [1.65, .2, 1.05], sourceIds: ['test'] });
  put(s, 'water-dropper', createDropper, [-2.4, 0, 1.75], { scale: .7 });
  put(s, 'conditions', createConditionsPanel, [0, 0, -1.7], { caption: 'Nhiệt độ · oxy', captionAt: [0, .9, -1.7] });
  put(s, 'day-record', createRecordBoard, [1.5, 0, 1.75], { scale: .7 });
  return s;
}
