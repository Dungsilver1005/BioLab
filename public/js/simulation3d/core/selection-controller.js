import { createInteractionEngine, InteractionEngineError } from './interaction-engine.js';
import { createObjectPicker } from './object-picker.js';
import { createSelectionFeedback } from './selection-feedback.js';

// Owns one existing P01 core; no second state machine or domain dispatch.
export function createSelectionController({ scene, camera, domElement, controls, scope = scene,
  isEnabled = () => true, onIntent = () => {}, onFeedback = () => {}, drag = null }) {
  const window = domElement?.ownerDocument?.defaultView;
  const pointers = new Set(), listeners = [], ignored = new Set();
  let mounted = false, enabled = true, notifying = false, press = null, hoverId = null;
  let dragFeature;
  const core = createInteractionEngine({ scene, camera, domElement, controls, adapter: { onIntent(event) {
    if (event.type === 'cancel') { dragFeature?.rollback(); clearTransient(); }
    notifying = true;
    try { syncFeedback(); onIntent(event); } finally { notifying = false; }
  } } });
  const picker = createObjectPicker({ scene, camera, domElement, interaction: core, scope, isEnabled, ignored });
  const feedback = createSelectionFeedback({ scene, camera, domElement, getRecord: core.getInteractable, ignored,
    onFeedback(snapshot) { const previous = notifying; notifying = true; try { onFeedback(snapshot); } finally { notifying = previous; } } });
  if (drag) {
    if (typeof drag.createController !== 'function' || typeof drag.policyFor !== 'function'
        || (drag.onDropCandidate !== undefined && typeof drag.onDropCandidate !== 'function')) throw new InteractionEngineError('INVALID_DEPENDENCIES');
    dragFeature = drag.createController({ camera, domElement, controls, interaction: core, isEligible: eligible,
      policyFor: drag.policyFor, onDropCandidate(candidate) {
        notifying = true;
        try { drag.onDropCandidate?.(candidate); } finally { notifying = false; }
      } });
  }
  function eligible(id) {
    const record = core.getInteractable(id);
    if (!record?.capabilities.select || !isEnabled(record)) return false;
    let inScope = false;
    for (let node = record.object; node; node = node.parent) {
      if (!node.visible) return false;
      if (node === scope) inScope = true;
      if (node === scene) return inScope;
    }
    return false;
  }
  function syncFeedback() {
    const id = core.getState().selectedId;
    feedback.update(id && eligible(id) ? id : null, hoverId && eligible(hoverId) ? hoverId : null, pointers.size > 0);
  }
  function writable() { if (notifying) throw new InteractionEngineError('REENTRANT_OPERATION'); }
  function clearTransient() { pointers.clear(); press = null; hoverId = null; }
  function cancel() { writable(); dragFeature?.rollback(); clearTransient(); const changed = core.dispatchIntent({ type: 'cancel' }); syncFeedback(); return changed; }
  function cameraState() {
    camera.updateWorldMatrix(true, false);
    return [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements];
  }
  const sameCamera = (before) => cameraState().every((value, i) => Math.abs(value - before[i]) < 1e-9);
  const inside = (event) => event.target === domElement;
  function pick(x, y) { return mounted && enabled ? picker.pick(x, y) : null; }
  function armDrag(event) {
    if (!mounted || !enabled || event.button !== 0) return;
    if (dragFeature.getState().phase !== 'idle') { cancel(); return; }
    if (pointers.size || event.isPrimary === false) return;
    dragFeature.arm(event, pick(event.clientX, event.clientY));
  }
  function pointerDown(event) {
    if (!enabled || event.button !== 0) return;
    pointers.add(event.pointerId);
    if (pointers.size !== 1 || event.isPrimary === false) { press = null; hoverId = null; syncFeedback(); return; }
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, camera: cameraState(), moved: false };
    hoverId = null; syncFeedback();
  }
  function pointerMove(event) {
    if (!enabled) return;
    if (dragFeature?.move(event)) {
      if (dragFeature.getState().phase === 'idle') press = null;
      hoverId = null; syncFeedback(); return;
    }
    if (press && event.pointerId === press.id && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press.moved = true;
    if (pointers.size || event.buttons) { hoverId = null; syncFeedback(); return; }
    hoverId = event.pointerType !== 'touch' && inside(event) ? pick(event.clientX, event.clientY)?.objectId ?? null : null;
    syncFeedback();
  }
  function pointerUp(event) {
    const started = press;
    pointers.delete(event.pointerId);
    if (started?.id === event.pointerId) press = null;
    if (dragFeature?.finish(event)) { hoverId = null; syncFeedback(); return; }
    if (!enabled || !started || started.id !== event.pointerId || pointers.size || event.button !== 0
        || started.moved || Math.hypot(event.clientX - started.x, event.clientY - started.y) > 6 || !sameCamera(started.camera)) return;
    const hit = pick(event.clientX, event.clientY);
    core.dispatchIntent(hit ? { type: 'select', objectId: hit.objectId } : { type: 'cancel' });
    hoverId = event.pointerType === 'touch' ? null : hit?.objectId ?? null;
    syncFeedback();
  }
  function abortGesture() {
    dragFeature?.rollback();
    clearTransient();
    if (mounted) core.dispatchIntent({ type: 'cancel' });
    syncFeedback();
  }
  function invalidateGesture() { if (dragFeature && dragFeature.getState().phase !== 'idle') cancel(); if (press) press.moved = true; hoverId = null; syncFeedback(); }
  function removeListeners() {
    for (const [target, type, fn, options] of listeners.splice(0)) target.removeEventListener(type, fn, options);
  }
  function mount() {
    writable();
    const changed = core.mount();
    if (!changed) return false;
    try {
      feedback.mount();
      for (const row of [
        ...(dragFeature ? [[domElement, 'pointerdown', armDrag, true]] : []),
        [domElement, 'pointerdown', pointerDown], [window, 'pointermove', pointerMove], [window, 'pointerup', pointerUp, true],
        [window, 'pointercancel', abortGesture], [domElement, 'lostpointercapture', (event) => {
          if (dragFeature && dragFeature.getState().pointerId === event.pointerId) cancel();
          press = null; pointers.delete(event.pointerId); syncFeedback();
        }],
        [domElement, 'pointerleave', () => { hoverId = null; syncFeedback(); }], [window, 'blur', abortGesture],
        [domElement, 'keydown', (event) => { if (event.key === 'Escape') { dragFeature?.rollback(); clearTransient(); syncFeedback(); } }],
        [domElement, 'webglcontextlost', () => dispose()], [domElement, 'wheel', invalidateGesture],
        ...(typeof controls.addEventListener === 'function' ? [[controls, 'change', invalidateGesture]] : []),
      ]) {
        listeners.push(row); row[0].addEventListener(row[1], row[2], row[3]);
      }
      mounted = true; syncFeedback(); return true;
    } catch (error) { removeListeners(); core.unmount(); feedback.unmount(); throw error; }
  }
  function unmount() {
    writable(); dragFeature?.rollback(); mounted = false; removeListeners(); clearTransient(); const changed = core.unmount(); feedback.unmount(); return changed;
  }
  function reset() { writable(); dragFeature?.rollback(); clearTransient(); const changed = core.reset(); syncFeedback(); return changed; }
  function dispose() { writable(); dragFeature?.rollback(); mounted = false; removeListeners(); clearTransient(); core.dispose(); feedback.unmount(); }
  return Object.freeze({ mount, unmount, reset, dispose, cancel, pick,
    registerInteractable(entry) { writable(); return core.registerInteractable(entry); },
    unregisterInteractable(id) { writable(); if (dragFeature && dragFeature.getState().objectId === id) dragFeature.rollback(); if (hoverId === id) hoverId = null; const changed = core.unregisterInteractable(id); syncFeedback(); return changed; },
    getState: core.getState, getInteractable: core.getInteractable, getHoverId: () => hoverId,
    setEnabled(value) {
      writable();
      if (typeof value !== 'boolean') throw new InteractionEngineError('INVALID_INTENT');
      enabled = value;
      if (!value) { dragFeature?.rollback(); clearTransient(); if (mounted) core.dispatchIntent({ type: 'cancel' }); }
      syncFeedback();
    },
    refresh() {
      writable();
      const selectedId = core.getState().selectedId;
      const draggingId = dragFeature?.getState().objectId;
      if (draggingId && !eligible(draggingId)) cancel();
      if (selectedId && !eligible(selectedId)) cancel();
      if (hoverId && !eligible(hoverId)) hoverId = null;
      syncFeedback();
    },
  });
}
