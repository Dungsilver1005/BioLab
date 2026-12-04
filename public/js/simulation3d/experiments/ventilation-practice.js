import { THREE } from '../../../vendor/three.js';
import { createExperimentScene } from './ventilation-scene.js';
import { extractPart } from '../assets/practice-models.js';
import { addAnchor, contactPair, definePractice, placeAt } from './practice-definition.js';
import { put, label } from './scene-builder.js';
import { ventilation } from '../../simulation/ventilation.js';
import { mountVentilation } from '../../views/physiology-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

const target = 'bottle-lung-model';
export function createDefinition() {
  return definePractice({ id: 'lung-ventilation', validate: ventilation.validate, mountControls: mountVentilation,
    createScene() {
      const s = createExperimentScene(), model = s.registry.get(target).object;
      for (const [id, names, text, position] of [
        ['tube', ['air-tube', 'bronchial-branch'], 'Ống dẫn khí', [-2.4, 0, -.7]],
        ['balloons', ['lung-balloon', 'balloon-neck'], 'Bóng phổi', [2.4, 0, -.5]],
        ['membrane', ['rubber-membrane', 'pull-tab'], 'Màng cao su', [0, 0, 1.6]],
      ]) {
        const part = extractPart(model, names, text), y = id === 'membrane' ? .18 : part.userData.assemblyY;
        if (id === 'membrane') {
          // An exposed pull handle stays reachable outside the rigid bottle,
          // including when the membrane is installed and viewed by touch.
          const surface = new THREE.MeshStandardMaterial({ color: 0x886880 });
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.3, 10), surface);
          handle.rotation.x = Math.PI / 2; handle.position.set(0, .14, .65);
          const grip = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 10), surface); grip.name = 'membrane-grip'; grip.position.set(0, .14, 1.35);
          part.add(handle, grip);
        }
        addAnchor(model, id, [0, y, 0]); put(s, id, () => part, position, { caption: text, captionAt: [position[0], .1, position[2] + .5] });
      }
      addAnchor(model, 'diaphragm_down', [0, 0, -1.2]); addAnchor(model, 'diaphragm_up', [0, 0, 1.2]);
      label(s, 'Kéo màng: xuống', [0, .03, -1.2], .9); label(s, 'Đẩy màng: lên', [0, .03, 1.2], .9);
      return s;
    },
    pairs: [
      ...['tube', 'balloons', 'membrane'].map((id) => contactPair(id, target, id, 'chamber', { anchorId: id,
        // Separate parts were normalized to y0; approach at bench height.
        approachOffset: [0, id === 'tube' ? -2.2 : id === 'balloons' ? -.8 : -.18, 0], tolerance: .6 })),
      ...['down', 'up'].map((direction) => ({ sourceId: 'membrane', targetId: target, anchorId: `diaphragm_${direction}`, tolerance: .45,
        action: { type: 'move_diaphragm', params: { direction } } })),
    ],
    project(content, data, layout) {
      for (const part of data.parts) placeAt(content, layout, part, target, part);
      if (data.parts.includes('membrane')) layout.membrane.position[1] = data.diaphragm === 'down' ? 0 : data.diaphragm === 'up' ? .35 : .18;
    },
    sync(content, data) {
      content.registry.get(target).object.getObjectByName('stopper').visible = data.sealed;
      const size = data.air === 'in' ? 1 : .65;
      content.registry.get('balloons').object.traverse((object) => { if (object.name === 'lung-balloon') object.scale.set(.36 * size, .64 * size, .4 * size); });
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
