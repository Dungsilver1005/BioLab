import { THREE } from '../../../vendor/three.js';
import { snapshotTransform } from './drag-motion.js';
import { createDragController } from './drag-controller.js';
import { applyTransform, matrixNear, transformMatrix } from './snap-resolver.js';

/** Provisional transform owner. commit requires a caller-supplied authoritative
 * local transform; neither geometry nor a drop can confirm experiment success. */
export function createSnapController({ resolver, scene, onIntent = () => {}, onFeedback = () => {} }) {
  let pending = null, helper = null, disposed = false, serial = 0, notifying = false, lastFeedback, previewCandidate = null;
  const seen = new WeakSet();
  function clear() {
    if (helper) { helper.removeFromParent(); helper.geometry.dispose(); helper.material.dispose(); helper = null; }
  }
  function show(result, provisional = false) {
    if (!result || helper?.userData.targetId !== result.targetId) clear();
    if (result && !helper) {
      helper = new THREE.Box3Helper(new THREE.Box3()); helper.userData.targetId = result.targetId;
      helper.name = 'snap-feedback'; helper.material.depthWrite = false; helper.raycast = () => {}; scene.add(helper);
    }
    if (result) { helper.box.setFromObject(resolver.getObject(result.targetId)); helper.material.color.setHex(provisional ? 0x7e57c2 : 0x2d9d59); }
    const snapshot = Object.freeze({ targetId: result?.targetId ?? null, anchorId: result?.anchorId ?? null, provisional });
    const key = JSON.stringify(snapshot); if (key === lastFeedback) return; lastFeedback = key;
    const previous = notifying; notifying = true;
    try { onFeedback(snapshot); } catch { /* Presentation observer only. */ }
    finally { notifying = previous; }
  }
  function owns(p) {
    const current = transformMatrix(snapshotTransform(p.object));
    return p.object.parent === p.parent && current && matrixNear(current.elements, p.applied.elements);
  }
  function rollback(token) {
    if (notifying || (token !== undefined && token !== pending?.intent.token)) return false;
    const p = pending; pending = null; previewCandidate = null; clear();
    // A state renderer may already have applied a newer authoritative transform.
    if (p && owns(p)) applyTransform(p.object, p.before);
    show(null); return Boolean(p);
  }
  function valid(p) {
    if (!owns(p) || resolver.getObject(p.intent.sourceId) !== p.object || resolver.getObject(p.intent.targetId) !== p.target) return false;
    const result = resolver.resolve(p.candidate);
    return result?.ruleId === p.result.ruleId && matrixNear(result.targetWorld, p.result.targetWorld)
      && matrixNear(result.parentWorld, p.result.parentWorld);
  }
  function preview(candidate) {
    if (disposed || notifying || pending) return null;
    previewCandidate = candidate;
    const result = resolver.resolve(candidate); show(result); return result;
  }
  function offer(candidate) {
    if (disposed || notifying || !candidate || typeof candidate !== 'object' || seen.has(candidate)) return null;
    seen.add(candidate); rollback();
    const object = resolver.getObject(candidate.objectId), before = transformMatrix(candidate.before);
    if (!object || !before) return null;
    const current = snapshotTransform(object), currentMatrix = transformMatrix(current);
    if (!currentMatrix || !matrixNear(currentMatrix.elements, before.elements) || !matrixNear(current.worldMatrix, candidate.before.worldMatrix)) return null;
    const result = resolver.resolve(candidate);
    if (!result) return null;
    const intent = Object.freeze({ version: 1, type: 'snap', token: ++serial, ownerId: candidate.ownerId,
      sourceId: result.sourceId, targetId: result.targetId, sourceAnchorId: result.sourceAnchorId,
      anchorId: result.anchorId, ruleId: result.ruleId, transform: result.transform });
    if (!applyTransform(object, result.transform)) return null;
    pending = { object, parent: object.parent, target: resolver.getObject(result.targetId), before: candidate.before,
      applied: transformMatrix(result.transform), candidate, result, intent };
    show(result, true);
    notifying = true;
    try { onIntent(intent); } catch { notifying = false; rollback(); return null; } finally { notifying = false; }
    return intent;
  }
  function commit(token, authoritativeTransform) {
    if (disposed || notifying || !pending || pending.intent.token !== token || !transformMatrix(authoritativeTransform)) return false;
    if (!valid(pending)) { rollback(token); return false; }
    const object = pending.object; pending = null;
    applyTransform(object, authoritativeTransform); show(null); return true;
  }
  function refresh() {
    if (notifying || disposed) return false;
    if (pending && !valid(pending)) { rollback(); return false; }
    if (pending) show(pending.result, true);
    else if (previewCandidate) show(resolver.resolve(previewCandidate));
    return Boolean(pending);
  }
  function dispose() { if (notifying) return; rollback(); disposed = true; }
  return Object.freeze({ preview, offer, commit, rollback, refresh, dispose,
    getState: () => Object.freeze({ disposed, intent: pending?.intent ?? null }) });
}

/** Opt-in selection drag factory. P03 stays unchanged and always rolls back
 * before onDropCandidate; only this P04 owner may then apply a provisional snap. */
export function createSnapDragController(options) {
  const { snap, ...dragOptions } = options;
  const drag = createDragController({ ...dragOptions, onDropCandidate(candidate) {
    snap.offer(candidate); dragOptions.onDropCandidate?.(candidate);
  } });
  function candidate() {
    const state = drag.getState(), record = options.interaction.getInteractable(state.objectId);
    if (state.phase !== 'dragging' || !record) return null;
    return { version: 1, objectId: record.id, ownerId: record.ownerId, proposed: snapshotTransform(record.object), insideCanvas: true, clamped: false };
  }
  return Object.freeze({
    arm(event, hit) {
      const pendingSource = snap.getState().intent?.sourceId;
      snap.rollback();
      // Picking happened before rollback. Its world hit is stale if this source
      // just moved back from a provisional placement; require a fresh gesture.
      if (pendingSource === hit?.objectId) return false;
      return drag.arm(event, hit);
    },
    move(event) {
      const handled = drag.move(event), c = candidate(), r = options.domElement.getBoundingClientRect();
      if (c && (event.clientX < r.left || event.clientX >= r.left + r.width || event.clientY < r.top || event.clientY >= r.top + r.height)) c.insideCanvas = false;
      if (handled) snap.preview(c);
      return handled;
    },
    finish(event) { snap.preview(null); return drag.finish(event); },
    rollback() { drag.rollback(); snap.rollback(); },
    cancel() { drag.cancel(); snap.rollback(); }, getState: drag.getState,
  });
}
