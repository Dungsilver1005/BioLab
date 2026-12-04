import { createDragMotion } from './drag-motion.js';

// A gesture feature of the existing selection controller, not another core.
// P01 owns controls while dragging; this feature holds them only while armed.
export function createDragController({ camera, domElement, controls, interaction, isEligible,
  policyFor, onDropCandidate = () => {} }) {
  let session = null;
  function releaseCapture(current) {
    if (!current.captured) return;
    try {
      if (!domElement.hasPointerCapture || domElement.hasPointerCapture(current.pointerId)) domElement.releasePointerCapture?.(current.pointerId);
    } catch { /* Detached canvas/unsupported capture still uses window events. */ }
  }
  function rollback() {
    const current = session;
    session = null; // Capture-loss events cannot reenter this gesture.
    if (!current) return;
    current.motion.rollback();
    if (current.pendingControls) controls.enabled = current.originalEnabled;
    releaseCapture(current);
  }
  function cancel() {
    rollback();
    const state = interaction.getState();
    if (state.mounted && !state.disposed) interaction.dispatchIntent({ type: 'cancel' });
  }
  function arm(event, hit) {
    if (session || !hit) return false;
    const record = interaction.getInteractable(hit.objectId);
    if (!record?.capabilities.drag || !isEligible(record.id)) return false;
    let policy, motion;
    try {
      policy = policyFor(record);
      if (!policy) return false;
      motion = createDragMotion({ object: record.object, camera, domElement, policy, grabPoint: hit.point });
    } catch { return false; } // Invalid policy never leaves orbit locked.
    session = { objectId: record.id, object: record.object, ownerId: record.ownerId, policyId: policy.id, motion,
      pointerId: event.pointerId, pointerType: event.pointerType || 'mouse', x: event.clientX, y: event.clientY,
      phase: 'armed', originalEnabled: controls.enabled, pendingControls: true, captured: false };
    controls.enabled = false; // Reserve movable input before OrbitControls sees down.
    try { domElement.setPointerCapture?.(event.pointerId); session.captured = typeof domElement.setPointerCapture === 'function'; }
    catch { /* Pointer capture is optional; window listeners remain available. */ }
    return true;
  }
  function update(event) {
    const current = session;
    if (!current || current.pointerId !== event.pointerId) return null;
    const record = interaction.getInteractable(current.objectId);
    if (!isEligible(current.objectId) || !record?.capabilities.drag || record.object !== current.object) { cancel(); return null; }
    if (current.phase === 'armed') {
      if (Math.hypot(event.clientX - current.x, event.clientY - current.y) <= 6) return null;
      controls.enabled = current.originalEnabled;
      current.pendingControls = false;
      interaction.dispatchIntent({ type: 'select', objectId: current.objectId });
      interaction.dispatchIntent({ type: 'drag', objectId: current.objectId });
      current.phase = 'dragging';
    }
    return current.motion.move(event.clientX, event.clientY);
  }
  function move(event) {
    if (!session || session.pointerId !== event.pointerId) return false;
    if (session.pointerType !== 'touch' && typeof event.buttons === 'number' && !(event.buttons & 1)) { cancel(); return true; }
    try {
      const next = update(event);
      if (session?.phase === 'dragging' && !next) cancel();
    } catch { cancel(); }
    return true;
  }
  function finish(event) {
    const current = session;
    if (!current || current.pointerId !== event.pointerId || event.button !== 0) return false;
    if (current.phase === 'armed' && Math.hypot(event.clientX - current.x, event.clientY - current.y) <= 6) {
      rollback(); return false; // Preserve P02 click/tap selection on release.
    }
    let next;
    try { next = update(event); } catch { cancel(); return true; }
    if (!next || !session || current.phase !== 'dragging') { cancel(); return true; }
    const candidate = Object.freeze({ version: 1, objectId: current.objectId, ownerId: current.ownerId,
      policyId: current.policyId, pointerId: current.pointerId, pointerType: current.pointerType,
      before: current.motion.before, proposed: next.transform, point: next.point,
      insideCanvas: next.insideCanvas, clamped: next.clamped });
    rollback(); // Observers see accepted transform; proposed lives only in candidate.
    try { interaction.dispatchIntent({ type: 'drop', objectId: current.objectId }); }
    catch { cancel(); return true; }
    try { onDropCandidate(candidate); } catch { /* Review callback cannot prevent rollback. */ }
    return true;
  }
  return Object.freeze({ arm, move, finish, rollback, cancel,
    getState: () => Object.freeze({ phase: session?.phase ?? 'idle', objectId: session?.objectId ?? null, pointerId: session?.pointerId ?? null }) });
}
