import { createSelectionController } from '../core/selection-controller.js';
import { createSnapController, createSnapDragController } from '../core/snap-controller.js';
import { createSnapResolver, applyTransform } from '../core/snap-resolver.js';
import { snapshotTransform } from '../core/drag-motion.js';
import { createEffectController } from '../core/effect-controller.js';
import { createExperimentBridge } from '../core/experiment-bridge.js';

const initialLayouts = new WeakMap();

export function createPracticeSession({ definition, controller, content, scene, camera, domElement, controls,
  reducedMotion = () => false, onChange = () => {}, onSelection = () => {}, onSnapFeedback = () => {}, onDrop = () => {} }) {
  let disposed = false, bridge, selection, latest, resetEffects = false;
  const previousInert = domElement.inert;
  const rest = initialLayouts.get(content) ?? Object.fromEntries([...content.registry].map(([id, { object }]) => [id, { ...snapshotTransform(object), visible: object.visible }]));
  initialLayouts.set(content, rest);
  const movable = new Set(definition.rules.map((r) => r.sourceId));
  function layout(state) {
    if (state.experiment_id !== definition.id || state.version !== 1) throw Error('INVALID_PRACTICE_STATE');
    const result = structuredClone(rest); definition.project(content, state.data, result); return result;
  }
  function canonical(state) {
    const result = layout(state);
    for (const [id, transform] of Object.entries(result)) {
      const object = content.registry.get(id).object; applyTransform(object, transform); object.visible = transform.visible;
    }
    definition.sync(content, state.data);
  }
  const effects = createEffectController({ reducedMotion, view: {
    project: (state) => structuredClone(state), isAlive: () => !disposed && content.root.parent === scene,
    sync: canonical, caption: () => '', message: (code) => code, dispose() {},
    begin({ before, after, action, accepted }) {
      if (!accepted || !before) return null;
      return { duration: 350, from: layout(before), to: layout(after), sourceId: definition.rules.find((r) => r.action ? JSON.stringify(r.action) === JSON.stringify(action) : r.tool === action.params?.tool)?.sourceId };
    },
    frame(plan, t) {
      for (const [id, transform] of Object.entries(plan.to)) {
        const object = content.registry.get(id).object, from = plan.from[id];
        object.quaternion.fromArray(transform.quaternion);
        object.position.set(...transform.position.map((v, i) => from.position[i] + (v - from.position[i]) * t));
        if (id === plan.sourceId && transform.position.every((v, i) => v === from.position[i])) object.rotation.z += Math.sin(t * Math.PI) * .015;
      }
    },
  } });
  const resolver = createSnapResolver({ scope: content.root, ownerId: definition.id, rules: definition.rules,
    getObject: (id) => content.registry.get(id)?.object });
  const snap = createSnapController({ resolver, scene, onFeedback: onSnapFeedback, onIntent(intent) { void bridge.submit(intent); } });
  function cancelSelection() { if (selection?.getState().mounted) selection.cancel(); }
  function clear() { cancelSelection(); snap.rollback(); effects.cancel(); latest = null; resetEffects = true; }
  const visual = {
    setBusy(value) { if (!disposed) domElement.inert = previousInert || (value && controller.getState().snapshot?.state.status !== 'completed'); },
    prepareSubmit() { effects.cancel(); }, clear, dispose,
    transformFor: (id, snapshot) => layout(snapshot.state)[id],
    present(snapshot, { action, animate, reset }) {
      cancelSelection(); snap.rollback(); latest = snapshot;
      if (animate && action && !reset && !resetEffects) effects.play({ ...snapshot, action }, { generation: effects.getState().generation });
      else effects.syncFromState(snapshot, { reset: reset || resetEffects });
      resetEffects = false;
    },
  };
  function beforeInput(event) {
    if (!bridge.getState().canInteract && controller.getState().snapshot?.state.status !== 'completed') {
      event.preventDefault(); event.stopImmediatePropagation(); return;
    }
    effects.cancel();
  }
  selection = createSelectionController({ scene, camera, domElement, controls, scope: content.root, onFeedback: onSelection,
    isEnabled: () => !disposed && Boolean(bridge?.getState().canInteract),
    drag: { createController: (options) => createSnapDragController({ ...options, snap }),
      policyFor: () => ({ id: `${definition.id}-bench`, frame: content.root, min: [-4.5, -3.2], max: [4.5, 3.2], surfaceY: 0 }),
      onDropCandidate(candidate) { onDrop({ objectId: candidate.objectId, hasSnap: Boolean(snap.getState().intent) }); } } });
  function dispose() {
    if (disposed) return; disposed = true;
    domElement.removeEventListener('pointerdown', beforeInput, true);
    domElement.removeEventListener('webglcontextlost', dispose, true);
    bridge?.dispose(); selection?.dispose(); snap.dispose(); effects.dispose(); latest = null; domElement.inert = previousInert;
  }
  try {
    bridge = createExperimentBridge({ controller, experimentId: definition.id, mapIntent: (intent) => definition.mapIntent(intent, controller.getState().snapshot), snap, visual, onChange });
    if (disposed) throw Error('BRIDGE_VISUAL_FAILED');
    domElement.addEventListener('pointerdown', beforeInput, true); domElement.addEventListener('webglcontextlost', dispose, true);
    selection.mount();
    for (const [id, { object }] of content.registry) selection.registerInteractable({ id, object, ownerId: definition.id, ownership: 'scene', capabilities: { select: true, drag: movable.has(id) } });
  } catch (error) { dispose(); throw error; }
  return Object.freeze({ submit: (action) => bridge.submit({ version: 1, type: 'control', action }), dispose,
    update: (now) => { if (!disposed) effects.update(now); }, getState: bridge.getState,
    getLayout: (state = latest?.state) => layout(state) });
}
