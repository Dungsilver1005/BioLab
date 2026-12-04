// Presentation intents only. No Three.js import, picking, transforms or domain IO.
const canvasOwners = new WeakMap();
const stableId = (value) => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
const eventTarget = (value) => value && ['addEventListener', 'removeEventListener'].every((key) => typeof value[key] === 'function');

export class InteractionEngineError extends Error {
  constructor(code) {
    super('Không thể thực hiện tương tác 3D.');
    this.name = 'InteractionEngineError';
    this.code = code;
  }
}
const fail = (code) => { throw new InteractionEngineError(code); };

/** Borrow scene/camera/canvas/controls. The adapter receives frozen presentation
 * notifications; it must not interpret a drop as an accepted domain action.
 * See docs/tasks/3d-phase2/INTERACTION_CONTRACT.md for lifecycle and intent schema.
 */
export function createInteractionEngine({ scene, camera, domElement, controls, adapter = {} } = {}) {
  const window = domElement?.ownerDocument?.defaultView;
  if (!scene?.isScene || !camera?.isCamera || !eventTarget(domElement) || !eventTarget(window)
      || typeof controls?.enabled !== 'boolean' || !adapter || typeof adapter !== 'object'
      || (adapter.onIntent !== undefined && typeof adapter.onIntent !== 'function')) fail('INVALID_DEPENDENCIES');
  const onIntent = adapter.onIntent?.bind(adapter);
  const registry = new Map();
  const objects = new Map();
  const listeners = [];
  const owner = {};
  let mounted = false, disposed = false, notifying = false;
  let phase = 'idle', selectedId = null, savedControls;

  function writable(requireMount = true) {
    if (notifying) fail('REENTRANT_OPERATION');
    if (disposed) fail('ENGINE_DISPOSED');
    if (requireMount && !mounted) fail('ENGINE_NOT_MOUNTED');
  }
  function getState() {
    return Object.freeze({ mounted, disposed, phase, selectedId,
      draggingId: phase === 'dragging' ? selectedId : null,
      registeredIds: Object.freeze([...registry.keys()]) });
  }
  function notify(type, objectId, reason = null) {
    if (!onIntent) return;
    notifying = true;
    try { onIntent(Object.freeze({ version: 1, type, objectId, reason, state: getState() })); }
    catch { /* Observer failures never interrupt cleanup or roll back local state. */ }
    finally { notifying = false; }
  }
  function restoreControls() {
    if (savedControls === undefined) return;
    controls.enabled = savedControls;
    savedControls = undefined;
  }
  function cancel(reason) {
    const objectId = selectedId;
    restoreControls();
    phase = 'idle'; selectedId = null;
    if (objectId !== null) notify('cancel', objectId, reason);
    return objectId !== null;
  }
  function belongsToScene(object) {
    for (let current = object; current; current = current.parent) if (current === scene) return true;
    return false;
  }
  function registerInteractable(entry) {
    writable();
    const { id, object, ownerId, capabilities, ownership } = entry ?? {};
    if (!stableId(id) || !stableId(ownerId) || ownership !== 'scene'
        || !object?.isObject3D || object === scene || object === camera
        || !capabilities || typeof capabilities.select !== 'boolean' || typeof capabilities.drag !== 'boolean'
        || (capabilities.drag && !capabilities.select)) fail('INVALID_INTERACTABLE');
    if (registry.has(id)) fail('DUPLICATE_ID');
    if (objects.has(object)) fail('DUPLICATE_OBJECT');
    if (!belongsToScene(object)) fail('OBJECT_OUTSIDE_SCENE');
    const record = Object.freeze({ id, object, ownerId, ownership,
      capabilities: Object.freeze({ select: capabilities.select, drag: capabilities.drag }) });
    registry.set(id, record); objects.set(object, id);
    return record;
  }
  function unregisterInteractable(id) {
    writable();
    const record = registry.get(id);
    if (!record) return false;
    registry.delete(id); objects.delete(record.object);
    if (selectedId === id) cancel('unregister');
    return true;
  }
  function dispatchIntent(intent) {
    writable();
    if (!intent || typeof intent !== 'object' || Array.isArray(intent)) fail('INVALID_INTENT');
    const { type, objectId } = intent;
    if (!['select', 'drag', 'drop', 'cancel'].includes(type)
        || !Object.hasOwn(intent, 'type') || (type !== 'cancel' && !Object.hasOwn(intent, 'objectId'))
        || Object.keys(intent).some((key) => !(type === 'cancel' ? ['type'] : ['type', 'objectId']).includes(key))
        || (type !== 'cancel' && !stableId(objectId))) fail('INVALID_INTENT');
    if (type === 'cancel') return cancel('adapter');
    const record = registry.get(objectId);
    if (!record) fail('UNKNOWN_ID');
    if (!belongsToScene(record.object)) {
      if (selectedId === objectId) cancel('detached');
      fail('OBJECT_OUTSIDE_SCENE');
    }
    if (type === 'select') {
      if (phase === 'dragging') fail('INVALID_TRANSITION');
      if (!record.capabilities.select) fail('CAPABILITY_DENIED');
      if (selectedId === objectId) return false;
      selectedId = objectId; phase = 'selected';
    } else if (type === 'drag') {
      if (phase !== 'selected' || selectedId !== objectId) fail('INVALID_TRANSITION');
      if (!record.capabilities.drag) fail('CAPABILITY_DENIED');
      savedControls = controls.enabled;
      controls.enabled = false;
      phase = 'dragging';
    } else {
      if (phase !== 'dragging' || selectedId !== objectId) fail('INVALID_TRANSITION');
      restoreControls(); phase = 'selected';
    }
    notify(type, objectId);
    return true;
  }
  function removeListeners() {
    for (const [target, type, listener] of listeners.splice(0)) target.removeEventListener(type, listener);
  }
  function mount() {
    writable(false);
    if (mounted) return false;
    if (canvasOwners.has(domElement)) fail('CANVAS_IN_USE');
    canvasOwners.set(domElement, owner);
    try {
      const cancelFromEvent = (reason) => { if (mounted && !notifying) cancel(reason); };
      for (const [target, type, listener] of [
        [domElement, 'keydown', (event) => { if (event.key === 'Escape') cancelFromEvent('escape'); }],
        [domElement, 'pointercancel', () => cancelFromEvent('pointercancel')],
        [domElement, 'webglcontextlost', () => cancelFromEvent('contextlost')],
        [window, 'blur', () => cancelFromEvent('blur')],
      ]) {
        listeners.push([target, type, listener]);
        target.addEventListener(type, listener);
      }
      mounted = true;
      return true;
    } catch (error) {
      removeListeners(); canvasOwners.delete(domElement);
      throw error;
    }
  }
  function release(reason) {
    mounted = false;
    removeListeners();
    if (canvasOwners.get(domElement) === owner) canvasOwners.delete(domElement);
    registry.clear(); objects.clear();
    cancel(reason);
  }
  function unmount() {
    if (disposed) return false;
    writable(false);
    if (!mounted) return false;
    release('unmount');
    return true;
  }
  function reset() {
    writable();
    return cancel('reset'); // Registry survives reset; re-register only after unmount.
  }
  function dispose() {
    if (disposed) return;
    writable(false);
    disposed = true;
    release('dispose');
  }
  return Object.freeze({ mount, unmount, registerInteractable, unregisterInteractable,
    getInteractable: (id) => registry.get(id) ?? null, getState, dispatchIntent, reset, dispose });
}
