import { THREE } from '../../../vendor/three.js';
import { transformMatrix } from '../core/snap-resolver.js';

// Lab definitions contain geometry and presentation only. Existing validators
// check action shape; the mounted controller/reducer decides order and outcome.
export function definePractice({ id, createScene, mountControls, validate, pairs = [], project = () => {}, sync = () => {} }) {
  const freeze = (value) => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
  const rules = pairs.map((pair, index) => freeze({ id: `${id}-${index}`, sourceAnchorId: 'surface', anchorId: 'surface', tolerance: .5, ...pair,
    ...(pair.action ? { action: structuredClone(pair.action) } : {}) }));
  function mapIntent(intent, snapshot) {
    if (!intent || intent.version !== 1) return null;
    if (intent.type === 'control') {
      if (Object.keys(intent).some((key) => !['version', 'type', 'action'].includes(key))) return null;
      try { validate(intent.action); return structuredClone(intent.action); } catch { return null; }
    }
    if (intent.type !== 'snap' || intent.ownerId !== id
      || Object.keys(intent).some((key) => !['version', 'type', 'token', 'ownerId', 'ruleId', 'sourceId', 'targetId', 'sourceAnchorId', 'anchorId', 'slot', 'transform', 'distance', 'priority', 'targetWorld', 'parentWorld'].includes(key))) return null;
    const rule = rules.find((r) => r.id === intent.ruleId);
    if (!rule || !['sourceId', 'targetId', 'sourceAnchorId', 'anchorId'].every((key) => intent[key] === rule[key]) || !transformMatrix(intent.transform)) return null;
    const action = rule.actionFor ? rule.actionFor(snapshot?.state.data) : rule.action ?? { type: 'use_tool', params: { tool: rule.tool, target: rule.target } };
    try { validate(action); return structuredClone(action); } catch { return null; }
  }
  return Object.freeze({ id, createScene, mountControls, rules: Object.freeze(rules), mapIntent, project, sync });
}

export function addAnchor(object, name, position) {
  const anchor = new THREE.Object3D(); anchor.name = `anchor:${name}`; anchor.position.set(...position); object.add(anchor); return anchor;
}
export function placeAt(content, layout, id, targetId, anchorId, offset = [0, 0, 0], scale) {
  const anchor = content.registry.get(targetId).object.getObjectByName(`anchor:${anchorId}`); anchor.updateMatrix();
  const matrix = transformMatrix(layout[targetId]).multiply(anchor.matrix).multiply(new THREE.Matrix4().makeTranslation(...offset));
  const p = new THREE.Vector3(), q = new THREE.Quaternion(); matrix.decompose(p, q, new THREE.Vector3());
  Object.assign(layout[id], { position: p.toArray(), quaternion: q.toArray(), ...(scale ? { scale: [scale, scale, scale] } : {}) });
}
export function contactPair(sourceId, targetId, tool, target, extra = {}) {
  return { sourceId, targetId, tool, target, ...extra };
}
