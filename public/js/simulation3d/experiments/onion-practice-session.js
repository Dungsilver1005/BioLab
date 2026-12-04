import { createSelectionController } from '../core/selection-controller.js';
import { createSnapController, createSnapDragController } from '../core/snap-controller.js';
import { createSnapResolver, applyTransform } from '../core/snap-resolver.js';
import { createEffectController } from '../core/effect-controller.js';
import { createExperimentBridge } from '../core/experiment-bridge.js';
import { createOnionEffectsView, getOnionVisualLayout } from './onion-effects.js';
import { mapOnionIntent } from './onion-action-adapter.js';
import { ONION_SNAP_RULES } from './onion-snap-config.js';
import { WORKBENCH_LAYOUT } from './onion-workbench.js';

// Headless integration for P07: no public practice UI/route and no owned scene
// engine. Caller supplies the SAME createLabController used by the mounted 2D.
export function createOnionPracticeSession({ controller, scene, camera, domElement, controls, content,
  reducedMotion = () => false, onFeedback = () => {}, onChange = () => {}, onSelection = () => {}, onSnapFeedback = () => {}, onDrop = () => {}, isOccupied = () => false }) {
  let effects = null, latest = null, disposed = false, bridge, selection;
  const previousInert = domElement.inert;
  const movable = new Set(['glass-slide', 'cover-slip', 'tweezers', 'dropper', 'onion-sample']);
  const resolver = createSnapResolver({ scope: content.root, ownerId: 'onion-epidermis',
    getObject: (id) => content.registry.get(id)?.object, rules: ONION_SNAP_RULES, isOccupied });
  const snap = createSnapController({ resolver, scene, onFeedback: onSnapFeedback, onIntent(intent) { void bridge.submit(intent); } });
  function canonical(snapshot) {
    const layout = getOnionVisualLayout(snapshot.state, content);
    for (const [id, transform] of Object.entries(layout)) {
      const object = content.registry.get(id).object; applyTransform(object, transform); object.visible = transform.visible;
    }
  }
  function releaseEffects() {
    effects?.dispose(); effects = null;
    if (latest && content.root.parent === scene) canonical(latest);
  }
  function clear() {
    if (selection?.getState().mounted) selection.cancel();
    snap.rollback(); releaseEffects(); latest = null;
  }
  const visual = {
    setBusy(value) {
      if (disposed) return;
      const completed = controller.getState().snapshot?.state.status === 'completed';
      // Completed work is read-only, but students can still inspect the camera.
      domElement.inert = previousInert || (value && !completed);
    },
    prepareSubmit(intent) { if (intent.type !== 'snap') effects?.cancel(); },
    transformFor(id, snapshot) {
      const { position, quaternion, scale } = getOnionVisualLayout(snapshot.state, content)[id];
      return { position, quaternion, scale };
    },
    present(snapshot, { action, animate, reset }) {
      if (selection?.getState().mounted) selection.cancel();
      snap.rollback();
      const previous = latest; latest = structuredClone(snapshot);
      const fresh = !effects;
      if (fresh) effects = createEffectController({ view: createOnionEffectsView({ scene, content }), reducedMotion, onFeedback });
      if (animate && action && previous && !reset && fresh) {
        effects.syncFromState(previous);
        effects.play({ ...snapshot, action }, { generation: effects.getState().generation });
      } else if (animate && action && !reset) effects.play({ ...snapshot, action }, { generation: effects.getState().generation });
      else effects.syncFromState(snapshot, { reset });
      if (effects.getState().disposed) throw Error('VISUAL_LEASE_LOST');
    },
    clear,
    dispose,
  };
  function beforeInput(event) {
    if (disposed || previousInert) { event.preventDefault(); event.stopImmediatePropagation(); return; }
    if (!bridge.getState().canInteract) {
      if (controller.getState().snapshot?.state.status === 'completed') return;
      event.preventDefault(); event.stopImmediatePropagation(); return;
    }
    // Runs before P03 arm/picking, so no hit captured from a partial P05 tween.
    releaseEffects();
  }
  function contextLost() { dispose(); }
  selection = createSelectionController({ scene, camera, domElement, controls, scope: content.root,
    onFeedback: onSelection,
    isEnabled: () => !disposed && Boolean(bridge?.getState().canInteract),
    drag: { createController: (options) => createSnapDragController({ ...options, snap }),
      policyFor: () => ({ id: 'onion-bench-horizontal-v1', frame: content.root,
        min: [-WORKBENCH_LAYOUT.width / 2, -WORKBENCH_LAYOUT.depth / 2], max: [WORKBENCH_LAYOUT.width / 2, WORKBENCH_LAYOUT.depth / 2], surfaceY: 0 }),
      onDropCandidate(candidate) { onDrop(Object.freeze({ objectId: candidate.objectId, hasSnap: Boolean(snap.getState().intent) })); } } });
  try {
    bridge = createExperimentBridge({ controller, experimentId: 'onion-epidermis', mapIntent: mapOnionIntent, snap, visual, onChange });
    if (disposed) { bridge.dispose(); throw Error('BRIDGE_VISUAL_FAILED'); }
    domElement.addEventListener('pointerdown', beforeInput, true);
    domElement.addEventListener('webglcontextlost', contextLost, true);
    selection.mount();
    for (const [id, entry] of content.registry) selection.registerInteractable({ id, object: entry.object,
      ownerId: 'onion-epidermis', ownership: 'scene', capabilities: { select: true, drag: movable.has(id) } });
  } catch (error) { dispose(); throw error; }
  function dispose() {
    if (disposed) return;
    disposed = true;
    domElement.removeEventListener('pointerdown', beforeInput, true); domElement.removeEventListener('webglcontextlost', contextLost, true);
    bridge?.dispose(); selection?.dispose(); snap.dispose(); releaseEffects(); latest = null; domElement.inert = previousInert;
  }
  return Object.freeze({ submit: (intent) => bridge.submit(intent), dispose,
    getState: () => Object.freeze({ ...bridge.getState(), disposed, effectsActive: effects?.getState().active ?? false }),
    update(nowMs) { if (!disposed) effects?.update(nowMs); },
    // Read-only seams for P07 selection labels and test inspection, not dispatch.
    getSelectionState: selection.getState, getSnapState: snap.getState, pick: selection.pick });
}
