// One existing lab controller is the sole business entrypoint. This bridge owns
// no transport, attempt, reducer, score calculator, network request or retry loop.
export function createExperimentBridge({ controller, experimentId, version = 1, mapIntent, snap, visual, onChange = () => {} }) {
  const initial = controller.getState();
  if (initial.experimentId !== experimentId || initial.version !== version || initial.destroyed) throw Error('INVALID_BRIDGE_CONTEXT');
  let disposed = false, faulted = false, reserved = false, owned = false, pendingIntent = null, lastToken = 0;
  let unsubscribe = () => {}, generation = initial.generation;
  function getState() {
    const c = controller.getState();
    return Object.freeze({ disposed, faulted, pending: reserved || c.busy, blocked: c.blocked,
      canInteract: !disposed && !faulted && !reserved && !c.busy && !c.blocked && !c.destroyed
        && Boolean(c.snapshot) && c.snapshot.state.status !== 'completed' });
  }
  function publish(error = null) {
    visual.setBusy?.(!getState().canInteract);
    try { onChange(Object.freeze({ ...getState(), error })); } catch { /* UI observer only. */ }
  }
  function rollback() { snap?.rollback(pendingIntent?.token); pendingIntent = null; }
  function handle(event) {
    if (disposed) return;
    if (event.type === 'destroy') { dispose(); return; }
    if (faulted) return;
    try {
      const reset = generation !== event.generation; generation = event.generation;
      if (event.type === 'reset') { rollback(); owned = reserved = false; visual.clear(); }
      if (['snapshot', 'result', 'error'].includes(event.type)) {
        if (pendingIntent) {
          if (owned && event.type === 'result' && event.snapshot.accepted) {
            const transform = visual.transformFor(pendingIntent.sourceId, event.snapshot);
            // If geometry/target changed in flight, commit may fail. The supplied
            // snapshot is still rendered below and always wins over the proposal.
            snap.commit(pendingIntent.token, transform);
          } else snap?.rollback(pendingIntent.token);
          pendingIntent = null;
        } else snap?.rollback();
        if (event.snapshot) visual.present(event.snapshot, { action: event.action, animate: owned && event.type === 'result', reset });
        owned = false;
      }
      publish(event.type === 'error' ? event.error : null);
    } catch (cause) {
      rollback(); faulted = true; visual.dispose(); publish({ code: 'BRIDGE_VISUAL_FAILED', message: 'Chưa thể đồng bộ cảnh 3D. Bạn có thể tiếp tục thực hành 2D.', cause });
    }
  }
  async function submit(intent) {
    if (!getState().canInteract) return;
    const action = mapIntent(intent);
    if (!action) return;
    if (intent.type === 'snap' && (!snap || snap.getState().intent !== intent || intent.token <= lastToken)) return;
    const current = controller.getState().generation;
    if (intent.type === 'snap') { lastToken = intent.token; pendingIntent = intent; }
    reserved = true;
    // P01/P04 callbacks are read-only and synchronous. Defer business dispatch
    // until they return; never mutate the selection/snap owner reentrantly.
    await Promise.resolve();
    if (disposed || faulted) return;
    const c = controller.getState();
    if (c.generation !== current || c.busy || c.blocked || c.destroyed) { rollback(); reserved = false; publish(); return; }
    try {
      owned = true; visual.prepareSubmit?.(intent); publish();
      const result = await controller.dispatch(action);
      return !disposed && current === controller.getState().generation ? result : undefined;
    } catch (cause) {
      rollback(); faulted = true; visual.dispose(); publish({ code: 'BRIDGE_VISUAL_FAILED', message: 'Chưa thể đồng bộ cảnh 3D. Bạn có thể tiếp tục thực hành 2D.', cause });
    } finally {
      if (!disposed) { owned = reserved = false; rollback(); publish(); }
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true; unsubscribe(); reserved = owned = false; rollback(); visual.dispose();
  }
  unsubscribe = controller.subscribe(handle);
  if (disposed) unsubscribe();
  return Object.freeze({ submit, dispose, getState });
}
