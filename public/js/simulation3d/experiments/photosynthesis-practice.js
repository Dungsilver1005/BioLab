import { THREE } from '../../../vendor/three.js';
import { createExperimentScene } from './photosynthesis-scene.js';
import { addAnchor, definePractice } from './practice-definition.js';
import { put, label } from './scene-builder.js';
import { createRecordBoard } from '../assets/biology-models.js';
import { photosynthesis } from '../../simulation/photosynthesis.js';
import { mountPhotosynthesis } from '../../views/photosynthesis-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

const levels = [0, 25, 50, 75, 100], x = (level) => -3.1 + level * .014;
export function createDefinition() {
  return definePractice({ id: 'photosynthesis-light', validate: photosynthesis.validate, mountControls: mountPhotosynthesis,
    createScene() {
      const s = createExperimentScene();
      const scale = put(s, 'light-scale', createRecordBoard, [0, 0, -1.5], { scale: .35 });
      for (const level of levels) { addAnchor(scale, `light_${level}`, [x(level) / .35, 0, .7 / .35]); label(s, `${level}`, [x(level), .05, -.8], .3); }
      const bubbles = new THREE.Group(); bubbles.name = 'practice-bubbles';
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshStandardMaterial({ color: 0x78ccdd, transparent: true, opacity: .6 }));
        b.position.set((i % 3 - 1) * .15, .7 + Math.floor(i / 3) * .3, .1); bubbles.add(b);
      }
      s.root.add(bubbles); return s;
    },
    pairs: levels.map((level) => ({ sourceId: 'light-source', targetId: 'light-scale', sourceAnchorId: 'surface', anchorId: `light_${level}`, tolerance: .16,
      action: { type: 'set_light', params: { level } } })),
    project(content, data, layout) { layout['light-source'].position = [x(data.light), 0, -.8]; },
    sync(content, data) {
      const bulb = content.registry.get('light-source').object.getObjectByName('bulb'); bulb.material.emissiveIntensity = data.light / 100;
      const last = data.trials.at(-1), bubbles = content.root.getObjectByName('practice-bubbles');
      bubbles.children.forEach((b, i) => { b.visible = Boolean(last && i < Math.floor(last.rate_index / 10)); });
      content.registry.get('co2-control').object.getObjectByName('control-knob').rotation.z = data.co2 / 100 * Math.PI;
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
