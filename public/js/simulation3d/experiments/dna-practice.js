import { THREE } from '../../../vendor/three.js';
import { createExhibit, put, label } from './scene-builder.js';
import { createDnaHelix } from '../assets/biology-models.js';
import { createNucleotide } from '../assets/practice-models.js';
import { addAnchor, contactPair, definePractice } from './practice-definition.js';
import { dna } from '../../simulation/dna.js';
import { mountDna } from '../../views/genetics-view.js';
import { mountConfiguredPractice } from '../views/practice-view.js';

const template = ['A', 'T', 'G', 'C', 'C', 'A'], complement = ['T', 'A', 'C', 'G', 'G', 'T'];
// Positions from the Day1 helix's authored backbone equation. Anchors below are
// taken from its actual complementary mesh, including the normalized visual.
export function createDefinition() {
  const pairs = [];
  // This small geometry-only probe reads factory anchors, with explicit cleanup.
  const probe = createDnaHelix(); probe.updateMatrixWorld(true);
  const slotPositions = complement.map((base, i) => probe.worldToLocal(probe.getObjectByName(`base:${base}:${i}`).getWorldPosition(new THREE.Vector3())).toArray());
  const geometries = new Set(), materials = new Set(); probe.traverse((o) => { if (o.geometry) geometries.add(o.geometry); if (o.material) materials.add(o.material); });
  geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
  for (const tool of ['A', 'T', 'G', 'C']) for (let i = 0; i < 6; i++) pairs.push(contactPair(`base-${tool}`, 'dna-six-pairs', tool, `position_${i + 1}`,
    { anchorId: `position_${i + 1}`, approachOffset: [0, -slotPositions[i][1], 0], tolerance: .17 }));
  return definePractice({ id: 'dna-complement', validate: dna.validate, mountControls: mountDna, pairs,
    createScene() {
      const s = createExhibit('dna-complement', { camera: [6, 6, 8], target: [0, 1, 0] }), helix = put(s, 'dna-six-pairs', createDnaHelix, [0, 0, 0]);
      slotPositions.forEach((p, i) => { addAnchor(helix, `position_${i + 1}`, p); label(s, `${i + 1}: ${template[i]}–?`, [p[0] - .4, p[1], p[2]], .65); });
      for (const [base, x, z] of [['A', -2.5, -.8], ['T', -2.5, 1], ['G', 2.2, -.8], ['C', 2.2, 1]]) put(s, `base-${base}`, () => createNucleotide(base), [x, 0, z], { caption: base, captionAt: [x, .1, z + .55] });
      label(s, 'Mạch mẫu 5′ → 3′ · mạch bổ sung 3′ → 5′', [0, .1, 2.1], 3);
      return s;
    },
    sync(content, data) {
      const helix = content.registry.get('dna-six-pairs').object;
      complement.forEach((base, i) => { helix.getObjectByName(`base:${base}:${i}`).visible = Boolean(data.pairs[i]); });
      let index = 0;
      helix.traverse((o) => { if (o.name === 'hydrogen-bond') {
        let slot = 0, end = template[0] === 'A' || template[0] === 'T' ? 2 : 3;
        while (index >= end && slot < 5) { slot++; end += ['G', 'C'].includes(template[slot]) ? 3 : 2; }
        o.visible = Boolean(data.pairs[slot]); index++;
      } });
    },
  });
}
export function mountPracticeView(container, options) { return mountConfiguredPractice(container, options, createDefinition()); }
