import { THREE } from '../../../vendor/three.js';

// Reuse the authored Day1 anatomy, giving movable pieces independent roots.
// Resources stay in one owned scene; nothing is cloned or disposed prematurely.
export function extractPart(model, names, label) {
  const group = new THREE.Group(), visual = model.getObjectByName('visual') ?? model.children.find((o) => o.type === 'Group');
  for (const object of [...visual.children]) if (names.includes(object.name)) { object.position.add(visual.position); group.add(object); }
  if (!group.children.length) throw Error('MISSING_MODEL_PART');
  const minY = new THREE.Box3().setFromObject(group).min.y;
  group.children.forEach((object) => { object.position.y -= minY; });
  group.userData = { label, assetId: model.userData.assetId, provenance: 'procedural/self-authored; Day1 part extraction', assemblyY: minY };
  const anchor = new THREE.Object3D(); anchor.name = 'anchor:surface'; group.add(anchor); return group;
}

export function createNucleotide(base) {
  const root = new THREE.Group(), colors = { A: 0xe0a785, T: 0xb8cf85, G: 0x90b7ce, C: 0xbd9cc5 };
  const material = new THREE.MeshStandardMaterial({ color: colors[base] });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .1, 6), material); ring.position.y = .06; root.add(ring);
  if (['A', 'G'].includes(base)) { const second = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .1, 5), material); second.position.set(.27, .06, 0); root.add(second); }
  const sugar = new THREE.Mesh(new THREE.SphereGeometry(.09, 12, 8), new THREE.MeshStandardMaterial({ color: 0x668c80 })); sugar.position.set(-.3, .09, 0); root.add(sugar);
  root.userData = { assetId: 'nucleotide-token', label: `Nucleotide ${base}`, provenance: 'procedural/self-authored; symbolic base token', base };
  const anchor = new THREE.Object3D(); anchor.name = 'anchor:surface'; root.add(anchor); return root;
}

export function createChromosomeToken(n) {
  const root = new THREE.Group(), material = new THREE.MeshStandardMaterial({ color: n <= 2 ? 0xc87873 : 0x5f96ae });
  const single = new THREE.Group(), double = new THREE.Group(); single.name = 'single'; double.name = 'double';
  function rod(parent, angle) { const o = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .55, 10), material); o.rotation.x = Math.PI / 2; o.rotation.z = angle; o.position.y = .09; parent.add(o); }
  rod(single, .15); rod(double, -.6); rod(double, .6);
  const center = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0xeac67e })); center.position.y = .09;
  root.add(single, double, center); root.userData = { assetId: 'chromosome-token', label: `Nhiễm sắc thể ${n}`, provenance: 'procedural/self-authored; model 2n=4' };
  const anchor = new THREE.Object3D(); anchor.name = 'anchor:surface'; root.add(anchor); return root;
}
export function createSpindle() {
  const root = new THREE.Group(), material = new THREE.MeshStandardMaterial({ color: 0xb4a172 });
  for (const x of [-1.1, 1.1]) for (let n = 0; n < 4; n++) {
    const a = new THREE.Vector3(x, .06, 0), b = new THREE.Vector3(0, .06, (n - 1.5) * .4), direction = b.clone().sub(a);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, direction.length(), 8), material);
    rod.position.copy(a).add(b).multiplyScalar(.5); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); root.add(rod);
  }
  root.userData = { assetId: 'spindle-token', label: 'Thoi phân bào', provenance: 'procedural/self-authored' };
  const anchor = new THREE.Object3D(); anchor.name = 'anchor:surface'; root.add(anchor); return root;
}
