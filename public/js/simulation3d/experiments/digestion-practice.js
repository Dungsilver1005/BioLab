import { createExperimentScene } from './digestion-scene.js';
import { addAnchor, contactPair, definePractice } from './practice-definition.js';
import { digestion } from '../../simulation/digestion.js';
import { mountDigestion } from '../../views/physiology-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

export function createDefinition() {
  return definePractice({ id: 'starch-digestion', validate: digestion.validate, mountControls: mountDigestion,
    createScene() {
      const s = createExperimentScene();
      // Separate preparation mouths make the two tube destinations unambiguous.
      s.registry.get('control-tube').object.position.x = -.85; s.registry.get('test-tube').object.position.x = .85;
      for (const name of ['control', 'test']) addAnchor(s.registry.get(`${name}-tube`).object, 'mouth', [0, 1.65, 0]);
      for (const name of ['starch', 'amylase', 'water', 'iodine']) addAnchor(s.registry.get(name).object, 'dispense', [0, .99, 0]);
      return s;
    },
    pairs: ['control', 'test'].flatMap((target) => ['starch', 'amylase', 'water', 'iodine'].map((tool) => contactPair(tool, `${target}-tube`, tool, target,
      { sourceAnchorId: 'dispense', anchorId: 'mouth', approachOffset: [0, -.84, 0], tolerance: .45 }))),
    sync(content, data) {
      for (const name of ['control', 'test']) {
        const sample = content.registry.get(`${name}-tube`).object.getObjectByName('sample'), tube = data.tubes[name];
        sample.visible = tube.starch;
        sample.material.color.setHex(tube.color === 'amber' ? 0xd2a34f : tube.color === 'blue_black' ? 0x373c68 : 0xe1dcc4);
      }
      content.registry.get('incubator').object.userData.observation = `${data.temperature} · ${data.incubated ? 'Đã ủ' : 'Chưa ủ'}`;
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
