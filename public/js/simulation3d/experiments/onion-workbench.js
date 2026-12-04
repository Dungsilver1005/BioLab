import { THREE } from '../../../vendor/three.js';
import { ASSET_IDS } from '../assets/asset-manifest.js';
import { ASSET_FACTORIES } from '../assets/lab-tools.js';

export const WORKBENCH_LAYOUT = Object.freeze({
  width: 6.8, depth: 4.6, surfaceY: 0,
  placements: Object.freeze(Object.fromEntries([
    ['microscope', -2, -0.5], ['glass-slide', 0.1, 0.65], ['cover-slip', 1.7, 0.65],
    ['tweezers', -0.65, -0.9], ['dropper', 0.4, -0.9], ['onion-sample', 1.65, -0.9], ['onion-bulb', -1.5, 1.25],
  ].map(([id, x, z]) => [id, Object.freeze([x, 0, z])]))),
});

/** Pure content factory. mountContent(root) transfers all resource ownership to
 * Scene Engine. Registry entries reference this root only; discard them with it.
 * Create a fresh workbench after disposal; no DOM, camera, RAF or HTTP here.
 */
export function createOnionWorkbench() {
  const root = new THREE.Group();
  root.name = 'onion-workbench';
  root.userData = { experimentId: 'onion-epidermis', previewOnly: true, provenance: 'procedural/self-authored' };
  const environment = new THREE.Group(); environment.name = 'environment';
  environment.userData.pickable = false;
  root.add(environment);
  const top = new THREE.MeshStandardMaterial({ color: 0xe3ebe6, roughness: 0.85 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x31666b, roughness: 0.7 });
  function board(name, size, position, material) {
    const object = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    object.name = name; object.position.set(...position); environment.add(object);
  }
  board('table-top', [WORKBENCH_LAYOUT.width, 0.16, WORKBENCH_LAYOUT.depth], [0, -0.08, 0], top);
  board('table-edge', [6.82, 0.09, 4.62], [0, -0.205, 0], trim);
  for (const x of [-2.9, 2.9]) for (const z of [-1.85, 1.85]) board('table-leg', [0.14, 0.9, 0.14], [x, -0.7, z], trim);
  // Flat work zones are part of the surface, not extra inventory or obstacles.
  const zone = new THREE.MeshStandardMaterial({ color: 0xc4d7cf, roughness: 0.9 });
  // Keep the zone's top just above the table to avoid coplanar depth flicker.
  board('preparation-zone', [2.6, 0.002, 1.2], [0.65, 0, 0.65], zone);
  const registry = new Map();
  for (const id of ASSET_IDS) {
    const object = ASSET_FACTORIES[id]();
    object.position.set(...WORKBENCH_LAYOUT.placements[id]);
    root.add(object);
    registry.set(id, { id, object, label: object.userData.label, metadata: object.userData });
  }
  root.updateMatrixWorld(true);
  return { root, registry };
}
