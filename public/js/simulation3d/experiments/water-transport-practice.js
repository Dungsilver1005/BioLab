import { createExperimentScene } from './water-transport-scene.js';
import { addAnchor, contactPair, definePractice, placeAt } from './practice-definition.js';
import { waterTransport } from '../../simulation/water-transport.js';
import { mountWater } from '../../views/water-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

const colors = { clear: 0xbedee5, red: 0xcc5b63, blue: 0x4974b8 };
export function createDefinition() {
  return definePractice({ id: 'stem-water-transport', validate: waterTransport.validate, mountControls: mountWater,
    createScene() {
      const s = createExperimentScene();
      for (const [name, x] of [['control', -2.1], ['test', 2.1]]) {
        s.registry.get(`${name}-celery`).object.position.set(x, 0, .7);
        const cup = s.registry.get(`${name}-cup`).object;
        addAnchor(cup, 'mouth', [0, 0, 0]); addAnchor(cup, 'cut', [0, .9, 0]);
      }
      return s;
    },
    pairs: ['control', 'test'].flatMap((name) => [
      contactPair(`${name}-celery`, `${name}-cup`, 'celery', name, { anchorId: 'mouth', tolerance: .6 }),
      ...['red', 'blue'].map((dye) => contactPair(`dye-${dye}`, `${name}-cup`, `dye_${dye}`, name, { sourceAnchorId: 'tip', anchorId: 'mouth', tolerance: .55 })),
      contactPair('scissors', `${name}-cup`, 'scissors', name, { anchorId: 'cut', approachOffset: [0, -.9, 0], tolerance: .55 }),
    ]),
    project(content, data, layout) {
      for (const name of ['control', 'test']) {
        if (data.cups[name].stem) placeAt(content, layout, `${name}-celery`, `${name}-cup`, 'mouth', [0, .14, 0]);
        layout[`${name}-section`].visible = data.observed.includes(name);
      }
    },
    sync(content, data) {
      for (const name of ['control', 'test']) {
        const color = colors[data.cups[name].dye];
        content.registry.get(`${name}-cup`).object.getObjectByName('water').material.color.setHex(color);
        for (const id of [`${name}-celery`, `${name}-section`]) content.registry.get(id).object.traverse((o) => {
          if (o.material?.color && /xylem|vascular/.test(o.name)) o.material.color.setHex(data.elapsed ? color : 0xbac890);
        });
      }
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
