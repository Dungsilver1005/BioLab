import { THREE } from '../../../vendor/three.js';

const freeze = (a) => Object.freeze([...a]);
export const matrixNear = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === 16 && b.length === 16
  && a.every((v, i) => Number.isFinite(v) && Number.isFinite(b[i]) && Math.abs(v - b[i]) < 1e-7);
export function transformMatrix(transform) {
  if (!transform || ![transform.position, transform.quaternion, transform.scale].every(Array.isArray)
      || transform.position.length !== 3 || transform.quaternion.length !== 4 || transform.scale.length !== 3
      || ![...transform.position, ...transform.quaternion, ...transform.scale].every(Number.isFinite)
      || transform.scale.some((v) => v <= 1e-8)
      || Math.abs(new THREE.Quaternion().fromArray(transform.quaternion).length() - 1) > 1e-7) return null;
  return new THREE.Matrix4().compose(new THREE.Vector3().fromArray(transform.position),
    new THREE.Quaternion().fromArray(transform.quaternion), new THREE.Vector3().fromArray(transform.scale));
}
export function applyTransform(object, transform) {
  if (!transformMatrix(transform)) return false;
  object.position.fromArray(transform.position); object.quaternion.fromArray(transform.quaternion); object.scale.fromArray(transform.scale);
  object.updateMatrix(); object.updateWorldMatrix(true, true); return true;
}
function descendant(object, root) {
  for (let node = object; node; node = node.parent) { if (!node.visible) return false; if (node === root) return true; }
  return false;
}
function anchor(object, id) { return object?.children.find((child) => child.name === `anchor:${id}`) ?? null; }
function validMatrix(m) { return m.elements.every(Number.isFinite) && m.determinant() > 1e-10; }
function snapshot(matrix) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  matrix.decompose(p, q, s);
  const result = Object.freeze({ position: freeze(p.toArray()), quaternion: freeze(q.toArray()), scale: freeze(s.toArray()) });
  const recomposed = transformMatrix(result);
  return recomposed && matrixNear(recomposed.elements, matrix.elements) ? result : null; // Reject unrepresentable shear.
}

/** Geometry only. Registry and live availability callbacks are borrowed. No
 * reducer, controls, DOM, mutations, cached world anchors or network access. */
export function createSnapResolver({ scope, ownerId, getObject, rules, isEnabled = () => true, isOccupied = () => false }) {
  const ids = new Set();
  const config = rules.map((r) => {
    if (!r.id || ids.has(r.id) || !r.sourceId || !r.targetId || r.sourceId === r.targetId || !r.sourceAnchorId || !r.anchorId
        || !Number.isFinite(r.tolerance) || r.tolerance <= 0 || !Number.isFinite(r.priority ?? 0)
        || [r.approachOffset ?? [0, 0, 0], r.offset ?? [0, 0, 0]].some((a) => !Array.isArray(a) || a.length !== 3 || !a.every(Number.isFinite))) throw Error('INVALID_SNAP_RULE');
    ids.add(r.id);
    return Object.freeze({ ...r, priority: r.priority ?? 0, approachOffset: freeze(r.approachOffset ?? [0, 0, 0]), offset: freeze(r.offset ?? [0, 0, 0]) });
  });
  function resolve(candidate) {
    if (!candidate || candidate.version !== 1 || candidate.ownerId !== ownerId || !candidate.insideCanvas || candidate.clamped) return null;
    const source = getObject(candidate.objectId), local = transformMatrix(candidate.proposed);
    if (!source?.parent || !source.matrixAutoUpdate || !local || !descendant(source, scope) || !isEnabled(candidate.objectId)) return null;
    source.updateWorldMatrix(true, true);
    if (!validMatrix(source.parent.matrixWorld)) return null;
    const proposedWorld = source.parent.matrixWorld.clone().multiply(local);
    if (!candidate.proposed.worldMatrix || !matrixNear(proposedWorld.elements, candidate.proposed.worldMatrix)) return null;
    const choices = [];
    for (const rule of config) {
      if (rule.sourceId !== candidate.objectId || !isEnabled(rule.targetId) || (rule.slot && isOccupied(rule.targetId, rule.slot, rule.sourceId))) continue;
      const target = getObject(rule.targetId), from = anchor(source, rule.sourceAnchorId), to = anchor(target, rule.anchorId);
      if (!from || !to || !descendant(target, scope) || !descendant(to, target) || !descendant(from, source)) continue;
      // Reject self/descendant destinations and singular/reflected transforms.
      if (descendant(target, source)) continue;
      target.updateWorldMatrix(true, true); from.updateMatrix();
      if (!validMatrix(to.matrixWorld) || !validMatrix(proposedWorld) || !snapshot(to.matrixWorld) || !snapshot(proposedWorld)) continue;
      const contact = new THREE.Vector3().setFromMatrixPosition(proposedWorld.clone().multiply(from.matrix));
      const approach = new THREE.Vector3().fromArray(rule.approachOffset).applyMatrix4(to.matrixWorld);
      const distance = contact.distanceTo(approach);
      if (distance > rule.tolerance + 1e-9) continue;
      const p = new THREE.Vector3().fromArray(rule.offset).applyMatrix4(to.matrixWorld), q = new THREE.Quaternion(), s = new THREE.Vector3();
      to.matrixWorld.decompose(new THREE.Vector3(), q, new THREE.Vector3());
      proposedWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), s);
      const destination = new THREE.Matrix4().compose(p, q, s).multiply(from.matrix.clone().invert());
      const transform = snapshot(source.parent.matrixWorld.clone().invert().multiply(destination));
      if (!transform) continue;
      choices.push(Object.freeze({ version: 1, ruleId: rule.id, sourceId: rule.sourceId, targetId: rule.targetId,
        sourceAnchorId: rule.sourceAnchorId, anchorId: rule.anchorId, slot: rule.slot ?? null,
        distance, priority: rule.priority, transform, targetWorld: freeze(to.matrixWorld.elements),
        parentWorld: freeze(source.parent.matrixWorld.elements) }));
    }
    choices.sort((a, b) => b.priority - a.priority || a.distance - b.distance || (a.ruleId < b.ruleId ? -1 : a.ruleId > b.ruleId ? 1 : 0));
    return choices[0] ?? null;
  }
  return Object.freeze({ resolve, getObject, rules: Object.freeze(config) });
}
