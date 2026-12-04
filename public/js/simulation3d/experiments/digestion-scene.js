import { createExhibit, put } from './scene-builder.js';
import { createWaterBath, createTestTube, createReagentBottle } from '../assets/biology-models.js';
export function createExperimentScene() {
  const s = createExhibit('starch-digestion');
  put(s, 'incubator', createWaterBath, [0, 0, -.4], { caption: 'Bể ủ · điều kiện mô hình', captionAt: [0, .2, 1] });
  put(s, 'control-tube', () => createTestTube(0x50547b), [-.55, .18, -.4], { containedIn: 'incubator', caption: 'Đối chứng', captionAt: [-.7, 2.05, -.4], sourceIds: ['control'] });
  put(s, 'test-tube', () => createTestTube(0xd9b45d), [.55, .18, -.4], { containedIn: 'incubator', caption: 'Amylase', captionAt: [.7, 2.05, -.4], sourceIds: ['test'] });
  for (const [id, text, x, z, color] of [['starch', 'Tinh bột', -2.3, -.8, 0xded6ba], ['amylase', 'Amylase', -2.3, .8, 0xc4c992], ['water', 'Nước', 2.3, -.8, 0x91bdcc], ['iodine', 'Iodine', 2.3, .8, 0xb3814d]]) {
    put(s, id, () => createReagentBottle(color), [x, 0, z], { caption: text, captionAt: [x, .2, z + .65], sourceIds: [id] });
  }
  return s;
}
