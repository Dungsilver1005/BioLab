import { THREE } from '../../../vendor/three.js';
import { BIOLOGY_MANIFEST } from './biology-manifest.js';

// All GPU allocations occur inside factories. Primitives form named anatomical
// structures; no single primitive stands in for an entire biological specimen.
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .6, ...extra });
const glass = () => mat(0x84cad3, { transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide });
function part(g, name, geometry, material, at = [0, 0, 0]) {
  const o = new THREE.Mesh(geometry, material); o.name = name; o.position.set(...at); g.add(o); return o;
}
const block = (g, n, size, m, p) => part(g, n, new THREE.BoxGeometry(...size), m, p);
function oval(g, n, size, m, p) { const o = part(g, n, new THREE.SphereGeometry(1, 20, 12), m, p); o.scale.set(...size); return o; }
function line(g, n, points, radius, m) {
  return part(g, n, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), Math.max(8, points.length * 4), radius, 8, false), m);
}
function rod(g, n, a, b, radius, m) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const o = part(g, n, new THREE.CylinderGeometry(radius, radius, from.distanceTo(to), 12), m);
  o.position.copy(from).add(to).multiplyScalar(.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); return o;
}
function ring(g, n, radius, tube, m, p, flat = false) {
  const o = part(g, n, new THREE.TorusGeometry(radius, tube, 8, 40), m, p); if (flat) o.rotation.x = Math.PI / 2; return o;
}
function finish(id, visual, extra = {}) {
  const root = new THREE.Group(); root.name = id;
  const bounds = new THREE.Box3().setFromObject(visual);
  visual.position.y -= bounds.min.y; root.add(visual);
  root.userData = { ...structuredClone(BIOLOGY_MANIFEST[id]), assetId: id, pickable: true, ...extra,
    anchors: { surface: [0, 0, 0], grip: [0, bounds.max.y - bounds.min.y, 0], observation: [0, (bounds.max.y - bounds.min.y) / 2, 0] } };
  for (const [name, at] of Object.entries(root.userData.anchors)) { const a = new THREE.Object3D(); a.name = `anchor:${name}`; a.position.set(...at); root.add(a); }
  return root;
}
function leaf(g, at, angle, size = .5) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-size, size * .45, -size * .55, size, 0, size * 1.4); s.bezierCurveTo(size * .55, size, size, size * .45, 0, 0);
  const o = part(g, 'leaf-blade', new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: false, curveSegments: 10 }), mat(0x479763), at);
  o.rotation.z = angle;
  const vein = rod(o, 'leaf-vein', [0, .02, .035], [0, size * 1.25, .035], .012, mat(0xb2cb7d));
  vein.userData.structure = 'vein';
}
export function createBeaker(color = 0x6dc3dc) {
  const g = new THREE.Group();
  part(g, 'glass-wall', new THREE.CylinderGeometry(.68, .61, 1.45, 40, 1, true), glass(), [0, .75, 0]);
  part(g, 'glass-bottom', new THREE.CylinderGeometry(.61, .61, .05, 40), glass(), [0, .04, 0]);
  ring(g, 'rim', .68, .027, mat(0x518d9b), [0, 1.48, 0], true);
  part(g, 'water', new THREE.CylinderGeometry(.595, .57, .95, 40), mat(color, { transparent: true, opacity: .22, depthWrite: false }), [0, .52, 0]);
  for (let i = 0; i < 4; i++) block(g, 'graduation', [.15, .018, .018], mat(0x35626c), [.32, .35 + i * .25, .57]);
  return finish('beaker', g);
}
export function createAquaticPlant() {
  const g = new THREE.Group(); rod(g, 'stem', [0, 0, 0], [0, 1.75, 0], .045, mat(0x32704d));
  for (let level = 0; level < 5; level++) for (const side of [-1, 1]) leaf(g, [0, .2 + level * .28, 0], side * (1 + level * .06), .26);
  for (const x of [-.18, 0, .18]) line(g, 'root', [[0, .1, 0], [x, 0, .06], [x * 1.5, -.1, .12]], .015, mat(0xddd2ac));
  return finish('aquatic-plant', g);
}
export function createLamp() {
  const g = new THREE.Group(), teal = mat(0x346b70);
  part(g, 'base', new THREE.CylinderGeometry(.6, .65, .12, 32), teal, [0, .06, 0]);
  rod(g, 'stand', [0, .1, 0], [0, 2.2, 0], .055, teal); rod(g, 'arm', [0, 2.2, 0], [.65, 2.5, 0], .055, teal);
  const shade = part(g, 'lamp-shade', new THREE.ConeGeometry(.45, .65, 24, 1, true), mat(0xe5b54e), [.83, 2.35, 0]); shade.rotation.z = -.8;
  oval(g, 'bulb', [.18, .23, .18], mat(0xffecc1, { emissive: 0xffd871, emissiveIntensity: .7 }), [1, 2.2, 0]);
  return finish('lamp', g);
}
export function createConditionsPanel() {
  const g = new THREE.Group(); block(g, 'housing', [1.2, .7, .5], mat(0x376b73), [0, .35, 0]);
  for (const x of [-.32, .32]) { const knob = part(g, 'control-knob', new THREE.CylinderGeometry(.14, .14, .12, 24), mat(0xe9cb73), [x, .3, .3]); knob.rotation.x = Math.PI / 2; }
  block(g, 'display', [.65, .16, .02], mat(0xc1e2ce), [0, .55, .26]);
  return finish('conditions-panel', g);
}
export function createRecordBoard() {
  const g = new THREE.Group(); block(g, 'board', [1.25, .07, 1], mat(0x96785c), [0, .04, 0]); block(g, 'paper', [1.1, .01, .85], mat(0xf6f1dc), [0, .084, 0]);
  for (let i = 0; i < 5; i++) block(g, 'table-rule', [.95, .005, .012], mat(0xa7b8ae), [0, .093, -.32 + i * .16]);
  block(g, 'table-column', [.012, .005, .8], mat(0xa7b8ae), [-.15, .093, 0]); return finish('record-board', g);
}
function bean(g, at, sprouted) {
  const s = new THREE.Shape(); s.moveTo(0, -.18); s.bezierCurveTo(-.29, -.25, -.34, .3, -.02, .32); s.bezierCurveTo(.28, .3, .29, -.2, .1, -.2); s.quadraticCurveTo(.02, -.08, 0, -.18);
  const o = part(g, 'seed', new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 2, steps: 1, curveSegments: 10 }), mat(0xbd8958), at); o.rotation.x = -Math.PI / 2;
  oval(o, 'hilum', [.045, .11, .025], mat(0xf1dca9), [.01, .02, .17]);
  if (sprouted) { line(g, 'radicle', [[at[0], at[1] + .14, at[2]], [at[0] + .18, at[1] + .33, at[2] + .1], [at[0] + .18, at[1] + .64, at[2]]], .025, mat(0xece5c7)); leaf(g, [at[0] + .18, at[1] + .6, at[2]], -.7, .13); }
}
export function createSeedTray(sprouted = false) {
  const g = new THREE.Group(), edge = mat(0x4b8181);
  block(g, 'tray-bottom', [2.65, .1, 1.7], edge, [0, .05, 0]); block(g, 'wet-pad', [2.5, .06, 1.55], mat(0xe6e3c7), [0, .13, 0]);
  for (const z of [-.85, .85]) block(g, 'tray-rim', [2.7, .2, .06], edge, [0, .17, z]);
  for (const x of [-1.33, 1.33]) block(g, 'tray-rim', [.06, .2, 1.7], edge, [x, .17, 0]);
  for (let i = 0; i < 10; i++) bean(g, [(i % 5 - 2) * .49, .18, i < 5 ? -.4 : .4], sprouted && i % 3 === 0);
  return finish('seed-tray', g, { seedCount: 10, illustrativeSprouts: sprouted ? 4 : 0 });
}
function cellBody(g, kind) {
  const isLeaf = kind === 'leaf';
  const s = new THREE.Shape();
  if (isLeaf) { s.moveTo(-.95, -.65); s.lineTo(.95, -.65); s.quadraticCurveTo(1.12, -.65, 1.12, -.45); s.lineTo(1.12, .5); s.quadraticCurveTo(1.12, .7, .92, .7); s.lineTo(-.9, .7); s.quadraticCurveTo(-1.12, .7, -1.12, .5); s.lineTo(-1.12, -.45); s.quadraticCurveTo(-1.12, -.65, -.95, -.65); }
  else { s.moveTo(-1, -.2); s.bezierCurveTo(-1.3, .7, .4, 1, 1.1, .3); s.bezierCurveTo(1.5, -.5, -.4, -1, -1, -.2); }
  const body = part(g, 'cytoplasm', new THREE.ExtrudeGeometry(s, { depth: .18, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 2, curveSegments: 24 }), mat(isLeaf ? 0xd3dda0 : 0xe9b2a4)); body.rotation.x = -Math.PI / 2;
  const points = s.getPoints(64).map((p) => [p.x, .2, -p.y]); points.push(points[0]);
  line(g, isLeaf ? 'cell-wall' : 'cell-membrane', points, isLeaf ? .075 : .04, mat(isLeaf ? 0x4b8051 : 0xa76079));
  if (isLeaf) { line(g, 'cell-membrane', points.map(([x, y, z]) => [x * .91, y + .01, z * .88]), .025, mat(0x7b9862)); oval(g, 'central-vacuole', [.65, .09, .42], mat(0xa4d7d8), [.12, .24, 0]); }
  oval(g, 'nucleus', [.24, .15, .2], mat(0x966dab), [-.6, .26, .1]); oval(g, 'nucleolus', [.07, .06, .06], mat(0x654b7b), [-.6, .4, .1]);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = .83 * Math.cos(a), z = .47 * Math.sin(a);
    const organelle = oval(g, isLeaf ? 'chloroplast' : 'mitochondrion', [.14, .07, .07], mat(isLeaf ? 0x3f864d : 0xd58a54), [x, .26, z]); organelle.rotation.y = -a;
    for (let j = 0; j < 3; j++) block(organelle, isLeaf ? 'thylakoid' : 'crista', [.015, .01, .075], mat(isLeaf ? 0xb0c36d : 0xf4c482), [-.06 + j * .06, .065, 0]);
  }
}
export function createLeafCell() { const g = new THREE.Group(); cellBody(g, 'leaf'); return finish('leaf-cell', g); }
export function createAnimalCell() { const g = new THREE.Group(); cellBody(g, 'animal'); return finish('animal-cell', g); }
export function createEuglena() {
  const g = new THREE.Group(); oval(g, 'spindle-body', [.42, .18, 1.05], mat(0x8fb877), [0, .2, 0]);
  oval(g, 'nucleus', [.13, .08, .17], mat(0x8b719f), [0, .35, .1]);
  for (let i = 0; i < 7; i++) oval(g, 'chloroplast', [.09, .045, .18], mat(0x2e744b), [.22 * Math.sin(i * 2.1), .35, -.65 + i * .2]);
  oval(g, 'eyespot', [.09, .05, .07], mat(0xce674b), [.16, .34, -.68]);
  line(g, 'flagellum', [[0, .24, -1], [.25, .28, -1.3], [-.2, .32, -1.7], [.2, .32, -2.05]], .018, mat(0x467e68));
  return finish('euglena', g);
}
export function createParamecium() {
  const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-.65, -.9, -.65, .75, -.2, 1); s.bezierCurveTo(.5, 1.15, .65, .3, .35, 0); s.bezierCurveTo(.18, -.35, .65, -.7, 0, -1);
  const body = part(g, 'slipper-body', new THREE.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .08, bevelThickness: .06, bevelSegments: 2, curveSegments: 24 }), mat(0xc6b0cf)); body.rotation.x = -Math.PI / 2;
  for (const p of s.getSpacedPoints(52).slice(0, -1)) rod(g, 'cilium', [p.x, .15, -p.y], [p.x * 1.2, .19, -p.y * 1.12], .012, mat(0x785f97));
  oval(g, 'macronucleus', [.14, .09, .3], mat(0x89619d), [-.15, .25, 0]);
  line(g, 'oral-groove', [[.3, .24, -.4], [.15, .27, 0], [.28, .24, .35]], .035, mat(0x815776));
  for (const z of [-.65, .65]) { ring(g, 'contractile-vacuole', .12, .015, mat(0x5eacc3), [0, .25, z], true); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; rod(g, 'vacuole-canal', [.12 * Math.cos(a), .25, z + .12 * Math.sin(a)], [.21 * Math.cos(a), .25, z + .21 * Math.sin(a)], .01, mat(0x5eacc3)); } }
  return finish('paramecium', g);
}
export function createCelery(color = 0xb6cb83) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const x = (i - 2) * .07; rod(g, 'petiole-rib', [x, 0, 0], [x * 1.3, 2.2, 0], .045, mat(0x85a95c)); rod(g, 'xylem-strand', [x, 0, .035], [x * 1.3, 2.05, .035], .012, mat(color)); }
  for (const side of [-1, 1]) { rod(g, 'leaf-stalk', [0, 1.8, 0], [side * .4, 2.45, 0], .025, mat(0x508457)); leaf(g, [side * .35, 2.3, 0], side * -.7, .4); leaf(g, [side * .17, 2.15, .02], side * 1.15, .3); }
  return finish('celery', g);
}
export function createStemSection(color = 0xbac890) {
  const g = new THREE.Group(); part(g, 'stem-tissue', new THREE.CylinderGeometry(.58, .58, .1, 40), mat(0xd2df9f), [0, .06, 0]);
  ring(g, 'epidermis', .57, .025, mat(0x588456), [0, .12, 0], true);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ring(g, 'xylem-vessel', .045, .018, mat(color), [.42 * Math.cos(a), .13, .42 * Math.sin(a)], true); }
  return finish('stem-section', g);
}
export function createScissors() {
  const g = new THREE.Group();
  for (const side of [-1, 1]) { ring(g, 'handle', .19, .055, mat(0x347e81), [side * .24, .08, .52], true); rod(g, 'blade', [side * .22, .08, .35], [-side * .2, .08, -.8], .035, mat(0xb1bcc7, { metalness: .5 })); }
  part(g, 'hinge', new THREE.CylinderGeometry(.07, .07, .07, 16), mat(0x617783), [0, .08, 0]); return finish('scissors', g);
}
export function createTestTube(color = 0xe6ce95) {
  const g = new THREE.Group(); const points = [new THREE.Vector2(0, 0), new THREE.Vector2(.13, .02), new THREE.Vector2(.23, .13), new THREE.Vector2(.24, .3), new THREE.Vector2(.24, 1.65)];
  part(g, 'round-glass-tube', new THREE.LatheGeometry(points, 32), glass()); ring(g, 'tube-rim', .24, .025, mat(0x5999a5), [0, 1.65, 0], true);
  part(g, 'sample', new THREE.CylinderGeometry(.21, .17, .7, 24), mat(color, { transparent: true, opacity: .7 }), [0, .5, 0]); return finish('test-tube', g);
}
export function createReagentBottle(color = 0xd8b66d) {
  const g = new THREE.Group(); part(g, 'bottle', new THREE.LatheGeometry([[0, 0], [.28, 0], [.29, .6], [.13, .74], [.13, .9]].map((p) => new THREE.Vector2(...p)), 24), mat(color));
  part(g, 'cap', new THREE.CylinderGeometry(.15, .15, .12, 24), mat(0x416971), [0, .93, 0]); block(g, 'label', [.4, .26, .02], mat(0xf5eed7), [0, .37, .28]); return finish('reagent-bottle', g);
}
export function createWaterBath() {
  const g = new THREE.Group(), casing = mat(0x659698);
  block(g, 'bath-base', [2.4, .14, 1.55], casing, [0, .07, 0]);
  for (const z of [-.75, .75]) block(g, 'bath-wall', [2.4, .48, .08], casing, [0, .3, z]);
  for (const x of [-1.15, 1.15]) block(g, 'bath-wall', [.08, .48, 1.5], casing, [x, .3, 0]);
  block(g, 'bath-water', [2.2, .25, 1.35], glass(), [0, .27, 0]);
  for (const z of [-.36, .36]) rod(g, 'tube-rack', [-1, .62, z], [1, .62, z], .035, mat(0xd5c59b)); return finish('water-bath', g);
}
export function createVentilationModel() {
  const g = new THREE.Group();
  const points = [[1, .25], [1, 2.2], [.9, 2.5], [.3, 2.9], [.3, 3.25]].map((p) => new THREE.Vector2(...p));
  part(g, 'rigid-bottle', new THREE.LatheGeometry(points, 40), glass()); ring(g, 'cut-bottle-rim', 1, .045, mat(0x4c8c98), [0, .25, 0], true);
  part(g, 'rubber-membrane', new THREE.ConeGeometry(1, .3, 40, 1, true), mat(0xc09cb9, { side: THREE.DoubleSide }), [0, .1, 0]);
  ring(g, 'pull-tab', .13, .035, mat(0x886880), [0, -.17, 0]);
  part(g, 'stopper', new THREE.CylinderGeometry(.32, .32, .2, 24), mat(0x769b9b), [0, 3.13, 0]);
  rod(g, 'air-tube', [0, 3.6, 0], [0, 2.35, 0], .08, mat(0xd5ba77));
  for (const side of [-1, 1]) { rod(g, 'bronchial-branch', [0, 2.35, 0], [side * .46, 1.95, 0], .07, mat(0xd5ba77)); oval(g, 'lung-balloon', [.36, .64, .4], mat(0xe3a8a0), [side * .46, 1.36, 0]); ring(g, 'balloon-neck', .08, .02, mat(0xc37e80), [side * .46, 1.96, 0], true); }
  return finish('ventilation-model', g);
}
function chromosome(g, x, z, duplicated, color) {
  const m = mat(color);
  if (duplicated) { rod(g, 'sister-chromatid', [x - .13, .18, z - .14], [x + .13, .18, z + .14], .047, m); rod(g, 'sister-chromatid', [x + .13, .18, z - .14], [x - .13, .18, z + .14], .047, m); }
  else rod(g, 'single-chromosome', [x, .18, z - .17], [x + .05, .18, z + .17], .045, m);
  oval(g, 'centromere', [.07, .065, .07], mat(0xeac67e), [x, .18, z]);
}
export function createMitosisCell(daughter = false) {
  const g = new THREE.Group(); oval(g, 'cell-interior', [1.35, .08, 1.05], mat(0xe6c8b8), [0, .08, 0]);
  const points = Array.from({ length: 49 }, (_, i) => { const a = i * Math.PI / 24; return [1.35 * Math.cos(a), .16, 1.05 * Math.sin(a)]; });
  line(g, 'cell-membrane', points, .04, mat(0xa17e96));
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .4; chromosome(g, daughter ? (i % 2 ? .3 : -.3) : 0, z, !daughter, i < 2 ? 0x8a69a5 : 0x427da1); }
  if (!daughter) for (const side of [-1, 1]) { oval(g, 'spindle-pole', [.08, .06, .08], mat(0xc89249), [side * 1.15, .17, 0]); for (let i = 0; i < 4; i++) line(g, 'spindle-fiber', [[side * 1.15, .17, 0], [side * .55, .19, (i - 1.5) * .32], [0, .18, (i - 1.5) * .4]], .012, mat(0xb4a172)); }
  return finish(daughter ? 'daughter-cell' : 'mitosis-cell', g, { chromosomeCount: 4, duplicated: !daughter });
}
export function createDnaHelix() {
  const g = new THREE.Group(), colors = { A: 0xd5ac59, T: 0x5a98a2, G: 0xae789d, C: 0x74a566 }, template = ['A', 'T', 'G', 'C', 'C', 'A'], complement = { A: 'T', T: 'A', G: 'C', C: 'G' };
  const pos = (t, side) => [side * .85 * Math.cos(t * .52), .3 + t * .6, side * .85 * Math.sin(t * .52)];
  for (const side of [-1, 1]) line(g, 'sugar-phosphate-backbone', Array.from({ length: 31 }, (_, i) => pos(i / 6, side)), .055, mat(side === 1 ? 0x547d88 : 0xb29a71));
  template.forEach((base, i) => {
    const other = complement[base], a = new THREE.Vector3(...pos(i, 1)), b = new THREE.Vector3(...pos(i, -1)), mid = a.clone().lerp(b, .5), bonds = ['G', 'C'].includes(base) ? 3 : 2;
    for (const [letter, start, end] of [[base, a, a.clone().lerp(b, .43)], [other, b, b.clone().lerp(a, .43)]]) {
      const o = rod(g, `base:${letter}:${i}`, start.toArray(), end.toArray(), .09, mat(colors[letter])); o.userData = { base: letter, position: i + 1 };
    }
    for (let j = 0; j < bonds; j++) { const offset = (j - (bonds - 1) / 2) * .07; rod(g, 'hydrogen-bond', [mid.x + .1 * Math.cos(i * .52), mid.y + offset, mid.z + .1 * Math.sin(i * .52)], [mid.x - .1 * Math.cos(i * .52), mid.y + offset, mid.z - .1 * Math.sin(i * .52)], .012, mat(0xcac4a5)); }
    for (const side of [-1, 1]) oval(g, 'phosphate', [.09, .09, .09], mat(0x697c86), pos(i, side));
  });
  for (const side of [-1, 1]) {
    const start = new THREE.Vector3(...pos(side === 1 ? 0 : 5, side)), end = new THREE.Vector3(...pos(side === 1 ? 5 : 0, side));
    const direction = end.clone().sub(start).normalize();
    const tip = start.clone().addScaledVector(direction, .4);
    rod(g, 'strand-direction', start.toArray(), tip.toArray(), .025, mat(0x4d7271));
    const head = part(g, 'direction-tip', new THREE.ConeGeometry(.085, .16, 12), mat(0x4d7271), tip.toArray());
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  }
  return finish('dna-helix', g, { template: 'ATGCCA', complementary: 'TACGGT', hydrogenBonds: [2, 2, 3, 3, 3, 2], antiparallel: true });
}

export const BIOLOGY_FACTORIES = Object.freeze({
  beaker: createBeaker, 'aquatic-plant': createAquaticPlant, lamp: createLamp, 'conditions-panel': createConditionsPanel,
  'record-board': createRecordBoard, 'seed-tray': createSeedTray, euglena: createEuglena, paramecium: createParamecium,
  'leaf-cell': createLeafCell, 'animal-cell': createAnimalCell, celery: createCelery, 'stem-section': createStemSection,
  scissors: createScissors, 'test-tube': createTestTube, 'reagent-bottle': createReagentBottle, 'water-bath': createWaterBath,
  'ventilation-model': createVentilationModel, 'mitosis-cell': () => createMitosisCell(), 'daughter-cell': () => createMitosisCell(true), 'dna-helix': createDnaHelix,
});
