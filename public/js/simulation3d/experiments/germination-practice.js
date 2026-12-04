import { THREE } from '../../../vendor/three.js';
import { createExperimentScene } from './germination-scene.js';
import { addAnchor, definePractice } from './practice-definition.js';
import { germination } from '../../simulation/germination.js';
import { mountGermination } from '../../views/germination-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

export function createDefinition() {
  return definePractice({ id: 'seed-germination', validate: germination.validate, mountControls: mountGermination,
    createScene() {
      const s = createExperimentScene(), stem = new THREE.CylinderGeometry(.018, .025, .5, 8), leaf = new THREE.SphereGeometry(.1, 10, 8);
      const green = new THREE.MeshStandardMaterial({ color: 0x50965b });
      for (const tray of ['control', 'test']) {
        const object = s.registry.get(`${tray}-tray`).object;
        // Replace the preview's fixed four illustrative sprouts with ten
        // individually addressable sprouts driven by recorded counts only.
        object.traverse((o) => { if (['radicle', 'leaf-blade'].includes(o.name)) o.visible = false; });
        addAnchor(object, 'water', [0, 0, 0]);
        const growth = new THREE.Group(); growth.name = 'practice-growth'; object.add(growth);
        for (let i = 0; i < 10; i++) {
          const seed = new THREE.Group(); seed.position.set((i % 5 - 2) * .49, .36, i < 5 ? -.4 : .4);
          const a = new THREE.Mesh(stem, green); a.position.y = .25;
          const b = new THREE.Mesh(leaf, green); b.position.set(.06, .5, 0); b.scale.set(1, .4, .7); seed.add(a, b); growth.add(seed);
        }
      }
      return s;
    },
    pairs: ['control', 'test'].map((tray) => ({ sourceId: 'water-dropper', sourceAnchorId: 'tip', targetId: `${tray}-tray`, anchorId: 'water', tolerance: .55,
      actionFor: (data) => data && ({ type: 'configure_tray', params: { tray, ...data[tray], water: true } }) })),
    sync(content, data) {
      for (const tray of ['control', 'test']) {
        const object = content.registry.get(`${tray}-tray`).object, count = data.history.at(-1)?.[`${tray}_count`] ?? 0;
        object.getObjectByName('practice-growth').children.forEach((seed, i) => { seed.visible = i < count; });
        object.userData.observation = `${count}/10 · ngày ${data.day}`;
      }
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
