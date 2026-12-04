import { createExhibit, put } from './scene-builder.js';
import { createBeaker, createCelery, createStemSection, createScissors } from '../assets/biology-models.js';
import { createDropper } from '../assets/lab-tools.js';
export function createExperimentScene() {
  const s = createExhibit('stem-water-transport');
  for (const [id, x, color] of [['control', -1.35, 0xbac890], ['test', 1.35, 0xc55463]]) {
    put(s, `${id}-cup`, () => createBeaker(id === 'test' ? 0xde8293 : 0x6dc3dc), [x, 0, -.65]);
    put(s, `${id}-celery`, () => createCelery(color), [x, .14, -.65], { containedIn: `${id}-cup` });
    put(s, `${id}-section`, () => createStemSection(color), [x, .02, 1.15], { caption: id === 'test' ? 'Mạch gỗ · nước màu' : 'Mạch gỗ · đối chứng', captionAt: [x, .2, 1.95] });
  }
  for (const [id, x, color] of [['red', -2.8, 0xc55463], ['blue', 2.8, 0x458cbb]]) {
    const dropper = put(s, `dye-${id}`, createDropper, [x, 0, .3], { scale: .7, sourceIds: [`dye_${id}`], caption: id === 'red' ? 'Màu đỏ' : 'Màu xanh', captionAt: [x, .3, 1.2] });
    dropper.traverse((o) => { if (o.material?.color && ['rubber-bulb', 'water'].includes(o.name)) o.material.color.setHex(color); });
  }
  put(s, 'scissors', createScissors, [0, 0, 1.2], { scale: .7 });
  return s;
}
