import { createExhibit, put, label } from './scene-builder.js';
import { createMitosisCell } from '../assets/biology-models.js';
import { createChromosomeToken, createSpindle } from '../assets/practice-models.js';
import { addAnchor, contactPair, definePractice, placeAt } from './practice-definition.js';
import { mitosis } from '../../simulation/mitosis.js';
import { mountMitosis } from '../../views/genetics-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

export function createDefinition() {
  return definePractice({ id: 'mitosis-model', validate: mitosis.validate, mountControls: mountMitosis,
    createScene() {
      const s = createExhibit('mitosis-model', { camera: [6, 7, 8], target: [0, .3, 0] });
      const mother = put(s, 'metaphase-cell', () => createMitosisCell(false), [0, 0, -.4], { caption: 'Tế bào mẹ · 2n=4', captionAt: [0, .1, -1.8] });
      mother.traverse((o) => { if (['sister-chromatid', 'centromere', 'spindle-pole', 'spindle-fiber'].includes(o.name)) o.visible = false; });
      addAnchor(mother, 'cell', [0, .16, 0]);
      for (let n = 1; n <= 4; n++) {
        addAnchor(mother, `equator_${n}`, [0, .24, (n - 2.5) * .4]);
        put(s, `chromosome_${n}`, () => createChromosomeToken(n), [n <= 2 ? -2.4 : 2.4, 0, n % 2 ? -.8 : .8], { caption: `NST ${n}` });
        put(s, `sister_${n}`, () => createChromosomeToken(n), [0, 0, 0]);
      }
      put(s, 'spindle', createSpindle, [0, 0, 1.7], { caption: 'Thoi phân bào', captionAt: [0, .1, 2.3] });
      for (const [id, x] of [['left-daughter', -1.5], ['right-daughter', 1.5]]) put(s, id, () => createMitosisCell(true), [x, 0, -.4], { scale: .85 });
      label(s, 'Xếp NST kép lên xích đạo, gắn thoi rồi phân li', [0, .1, -2.3], 3.2); return s;
    },
    pairs: [
      ...[1, 2, 3, 4].map((n) => contactPair(`chromosome_${n}`, 'metaphase-cell', `chromosome_${n}`, 'equator', { anchorId: `equator_${n}`, approachOffset: [0, -.24, 0], tolerance: .17 })),
      contactPair('spindle', 'metaphase-cell', 'spindle', 'cell', { anchorId: 'cell', approachOffset: [0, -.16, 0], tolerance: .5 }),
    ],
    project(content, data, layout) {
      layout['metaphase-cell'].visible = data.daughter_cells !== 2;
      layout['left-daughter'].visible = layout['right-daughter'].visible = data.daughter_cells === 2;
      for (let n = 1; n <= 4; n++) {
        const id = `chromosome_${n}`, sister = `sister_${n}`;
        if (data.aligned.includes(n)) placeAt(content, layout, id, 'metaphase-cell', `equator_${n}`);
        if (data.separated) { layout[id].position = [-.75, .24, -.4 + (n - 2.5) * .4]; layout[sister].position = [.75, .24, -.4 + (n - 2.5) * .4]; }
        layout[id].visible = data.daughter_cells !== 2; layout[sister].visible = data.separated && data.daughter_cells !== 2;
      }
      if (data.spindle) placeAt(content, layout, 'spindle', 'metaphase-cell', 'cell');
      layout.spindle.visible = !data.separated && data.daughter_cells !== 2;
    },
    sync(content, data) {
      for (let n = 1; n <= 4; n++) for (const id of [`chromosome_${n}`, `sister_${n}`]) {
        const object = content.registry.get(id).object, double = data.duplicated && !data.separated;
        object.getObjectByName('single').visible = !double; object.getObjectByName('double').visible = double;
      }
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
