import { THREE } from '../../../vendor/three.js';

// Content only: no renderer, controls, animation loop or application state.
export function createExhibit(slug, { kind = 'bench', camera = [7, 6, 9], target = [0, .5, 0] } = {}) {
  const root = new THREE.Group(), registry = new Map();
  root.name = `${slug}-preview`;
  root.userData = { experimentId: slug, previewOnly: true, provenance: 'procedural/self-authored', fixedIllustration: true };
  const surface = new THREE.MeshStandardMaterial({ color: 0xe1e9df, roughness: .85 });
  const base = new THREE.Mesh(kind === 'structure' ? new THREE.CylinderGeometry(3.4, 3.45, .14, 64) : new THREE.BoxGeometry(7, .14, 4.8), surface);
  base.name = kind === 'structure' ? 'exhibition-plinth' : 'work-surface'; base.position.y = -.07; root.add(base);
  if (kind === 'bench') {
    const trim = new THREE.MeshStandardMaterial({ color: 0x447d7b });
    for (const x of [-3, 3]) for (const z of [-2, 2]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(.12, .6, .12), trim); leg.name = 'bench-leg'; leg.position.set(x, -.4, z); root.add(leg); }
  }
  const cameraConfig = { position: camera, target };
  return { root, registry, camera: cameraConfig };
}
export function label(scene, text, position, width = 1.8) {
  // Labels are authored text, never a network image or external font. Node-side
  // geometry validation has no DOM; browser gets an exclusively owned texture.
  if (!globalThis.document?.createElement) return;
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#f6f5e9'; ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#bed1c6'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 508, 92);
  ctx.fillStyle = '#214c43'; ctx.font = '600 32px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 256, 48, 484);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  // Three sprites normally share a module-level quad. Clone it so releasing one
  // owned scene cannot invalidate another scene or retain its dispose listeners.
  sprite.geometry = sprite.geometry.clone();
  sprite.name = `label:${text}`; sprite.position.set(...position); sprite.scale.set(width, width * 96 / 512, 1); scene.root.add(sprite);
}
export function put(scene, id, factory, position, { scale = 1, caption, captionAt, sourceIds, containedIn } = {}) {
  if (scene.registry.has(id)) throw new Error('DUPLICATE_MODEL_ID');
  const object = factory(); object.position.set(...position); object.scale.setScalar(scale);
  object.userData.instanceId = id;
  if (sourceIds) object.userData.sourceIds = [...sourceIds];
  if (containedIn) object.userData.containedIn = containedIn;
  scene.root.add(object); scene.registry.set(id, { id, object, label: caption ?? object.userData.label, metadata: object.userData });
  if (caption) label(scene, caption, captionAt ?? [position[0], position[1] + .15, position[2] + .95]);
  return object;
}
