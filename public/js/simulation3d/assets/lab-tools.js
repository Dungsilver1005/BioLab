import { THREE } from '../../../vendor/three.js';
import { ASSET_MANIFEST } from './asset-manifest.js';

// No module-level GPU resources. Sharing is confined to one factory invocation;
// every returned root can transfer exclusive ownership to the P03 engine.
const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
const metal = () => material(0x9aaebc, { metalness: 0.55, roughness: 0.32 });
const glass = () => material(0x98d9e6, { transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.2, side: THREE.DoubleSide });
function mesh(group, name, geometry, surface, position = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, surface);
  object.name = name;
  object.position.set(...position);
  group.add(object);
  return object;
}
function box(group, name, size, surface, position) {
  return mesh(group, name, new THREE.BoxGeometry(...size), surface, position);
}
function rod(group, name, from, to, radius, surface, endRadius = radius) {
  const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
  const object = mesh(group, name, new THREE.CylinderGeometry(endRadius, radius, start.distanceTo(end), 12), surface);
  object.position.copy(start).add(end).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
  return object;
}
function finish(id, visual, anchors = {}) {
  const root = new THREE.Group();
  root.name = id;
  root.add(visual);
  visual.name = 'visual';
  // All assets rest on y=0 regardless of their internal primitive construction.
  const bounds = new THREE.Box3().setFromObject(visual);
  visual.position.y -= bounds.min.y;
  const metadata = structuredClone(ASSET_MANIFEST[id]);
  root.userData = { ...metadata, assetId: id, pickable: true, anchors: { surface: [0, 0, 0], ...anchors } };
  for (const [name, position] of Object.entries(root.userData.anchors)) {
    const anchor = new THREE.Object3D();
    anchor.name = `anchor:${name}`;
    anchor.position.set(...position);
    root.add(anchor);
  }
  return root;
}

export function createMicroscope() {
  const g = new THREE.Group(), ivory = material(0xe4eae6), teal = material(0x186b70), dark = material(0x233441), steel = metal();
  box(g, 'base', [1.4, 0.18, 1.5], ivory, [0, 0.11, 0]);
  box(g, 'base-trim', [1.32, 0.04, 1.42], teal, [0, 0.02, 0]);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, -0.48), new THREE.Vector3(0, 1.1, -0.62),
    new THREE.Vector3(0, 1.95, -0.48), new THREE.Vector3(0, 2.12, 0.02),
  ]);
  mesh(g, 'arm', new THREE.TubeGeometry(curve, 12, 0.16, 8, false), ivory);
  box(g, 'stage-support', [0.25, 0.18, 0.7], teal, [0, 0.92, -0.18]);
  // A real opening through the stage above the illuminator.
  const shape = new THREE.Shape();
  shape.moveTo(-0.6, -0.44); shape.lineTo(0.6, -0.44); shape.lineTo(0.6, 0.44); shape.lineTo(-0.6, 0.44); shape.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, 0.15, 0, Math.PI * 2, true); shape.holes.push(hole);
  const stage = mesh(g, 'specimen-stage', new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false, curveSegments: 12 }), dark, [0, 1.01, 0.2]);
  stage.rotation.x = -Math.PI / 2;
  for (const x of [-0.36, 0.36]) box(g, 'stage-clip', [0.045, 0.025, 0.38], steel, [x, 1.1, 0.2]);
  rod(g, 'illuminator', [0, 0.21, 0.2], [0, 0.34, 0.2], 0.24, teal);
  rod(g, 'light-disc', [0, 0.341, 0.2], [0, 0.35, 0.2], 0.18, material(0xf1eee0));
  rod(g, 'optical-body', [0, 1.82, 0.2], [0, 2.25, 0.02], 0.17, ivory);
  rod(g, 'eyepiece-tube', [0, 2.2, 0.03], [0, 2.63, -0.17], 0.115, dark);
  rod(g, 'eyepiece-rim', [0, 2.6, -0.156], [0, 2.68, -0.194], 0.145, teal);
  rod(g, 'nosepiece', [0, 1.78, 0.2], [0, 1.85, 0.2], 0.3, dark);
  for (const [x, z, length, color] of [[-0.2, 0.23, 0.26, 0xc9534a], [0.18, 0.3, 0.38, 0xe4b346], [0.05, -0.03, 0.3, 0x4885be]]) {
    rod(g, 'objective', [x, 1.78 - length, z], [x, 1.77, z], 0.075, steel);
    rod(g, 'objective-band', [x, 1.81 - length, z], [x, 1.86 - length, z], 0.078, material(color));
  }
  for (const side of [-1, 1]) {
    rod(g, 'coarse-focus', [side * 0.13, 1.47, -0.52], [side * 0.39, 1.47, -0.52], 0.19, dark);
    rod(g, 'fine-focus', [side * 0.39, 1.47, -0.52], [side * 0.47, 1.47, -0.52], 0.105, teal);
  }
  return finish('microscope', g, { stage: [0, 1.11, 0.2], eyepiece: [0, 2.68, -0.194], grip: [0, 1.5, -0.62] });
}

function slide(id, width, depth, height) {
  const g = new THREE.Group(), edge = material(0x3d97aa, { metalness: 0.15 });
  box(g, 'glass', [width, height, depth], glass(), [0, height / 2, 0]);
  // Thin opaque edges keep transparent glass legible on the pale work surface.
  for (const z of [-depth / 2, depth / 2]) box(g, 'glass-edge', [width, height, 0.012], edge, [0, height / 2, z]);
  for (const x of [-width / 2, width / 2]) box(g, 'glass-edge', [0.012, height, depth], edge, [x, height / 2, 0]);
  if (id === 'glass-slide') box(g, 'frosted-label', [0.25, 0.003, depth - 0.025], material(0xf5f6eb), [-width / 2 + 0.145, height + 0.0015, 0]);
  return finish(id, g, { sample: [0, height + 0.005, 0], grip: [-width / 2 + 0.1, height / 2, 0] });
}
export function createGlassSlide() { return slide('glass-slide', 1.35, 0.5, 0.035); }
export function createCoverSlip() { return slide('cover-slip', 0.48, 0.48, 0.018); }

export function createTweezers() {
  const g = new THREE.Group(), steel = metal();
  for (const side of [-1, 1]) {
    // Closed heel, spring branches and inward gripping tips, resting horizontally.
    rod(g, 'branch', [side * 0.025, 0.07, -0.7], [side * 0.13, 0.07, 0.46], 0.038, steel, 0.024);
    rod(g, 'gripping-tip', [side * 0.13, 0.07, 0.46], [side * 0.055, 0.035, 0.72], 0.024, steel, 0.012);
    for (let i = 0; i < 4; i++) box(g, 'grip-ridge', [0.07, 0.02, 0.022], steel, [side * (0.055 + i * 0.007), 0.105, -0.37 + i * 0.075]);
  }
  box(g, 'heel', [0.1, 0.065, 0.1], steel, [0, 0.07, -0.68]);
  return finish('tweezers', g, { grip: [0, 0.09, -0.4], tip: [0, 0.04, 0.72] });
}

export function createDropper() {
  const g = new THREE.Group(), teal = material(0x197e83), clear = glass();
  rod(g, 'glass-barrel', [0, 0.17, -0.25], [0, 0.17, 0.55], 0.095, clear, 0.075);
  rod(g, 'water', [0, 0.17, -0.2], [0, 0.17, 0.5], 0.055, material(0x5aafce, { transparent: true, opacity: 0.7 }));
  rod(g, 'nozzle', [0, 0.17, 0.55], [0, 0.17, 0.78], 0.075, clear, 0.018);
  const bulb = mesh(g, 'rubber-bulb', new THREE.SphereGeometry(1, 16, 10), teal, [0, 0.17, -0.46]);
  bulb.scale.set(0.17, 0.17, 0.3);
  rod(g, 'collar', [0, 0.17, -0.28], [0, 0.17, -0.18], 0.112, teal);
  return finish('dropper', g, { grip: [0, 0.17, -0.46], tip: [0, 0.17, 0.78] });
}

export function createOnionSample() {
  const g = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(0.7, 0.48, 6, 4);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    positions.setY(i, 0.025 + 0.025 * Math.cos(x * 8) * Math.sin(z * 6));
  }
  geometry.computeVertexNormals();
  mesh(g, 'epidermis-layer', geometry, material(0xefcc9f, { side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  // An offset second edge suggests a thin peeled membrane, not a microscopic cell view.
  const edge = new THREE.Mesh(geometry.clone(), material(0xe0b682, { side: THREE.DoubleSide }));
  edge.name = 'peeled-edge'; edge.position.set(0.025, -0.012, 0.018); g.add(edge);
  return finish('onion-sample', g, { grip: [-0.28, 0.04, 0.15] });
}

export function createOnionBulb() {
  const g = new THREE.Group(), skin = material(0xb77849);
  const bulb = mesh(g, 'outer-skin', new THREE.SphereGeometry(0.53, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), skin, [0, 0.48, 0]);
  bulb.scale.y = 0.9;
  // Horizontal cut face with concentric flesh layers. No chloroplasts/nuclei.
  for (let i = 0; i < 7; i++) {
    const radius = 0.52 - i * 0.07;
    const layer = mesh(g, 'onion-layer', new THREE.CircleGeometry(radius, 32), material(i % 2 ? 0xf5e6ca : 0xd9b27e), [0, 0.485 + i * 0.001, 0]);
    layer.rotation.x = -Math.PI / 2;
  }
  for (let i = -1; i <= 1; i++) rod(g, 'root-fibre', [i * 0.045, 0.06, 0], [i * 0.08, 0.01, 0.12], 0.012, skin, 0.005);
  return finish('onion-bulb', g, { sample: [0, 0.5, 0], grip: [0.3, 0.25, 0] });
}

export const ASSET_FACTORIES = Object.freeze({
  microscope: createMicroscope, 'glass-slide': createGlassSlide, 'cover-slip': createCoverSlip,
  tweezers: createTweezers, dropper: createDropper, 'onion-sample': createOnionSample, 'onion-bulb': createOnionBulb,
});
