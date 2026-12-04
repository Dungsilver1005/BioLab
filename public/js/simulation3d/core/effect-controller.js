// Presentation scheduler. The caller supplies confirmed results and snapshots;
// this module never calls a reducer/transport or infers acceptance from geometry.
// update(nowMs) belongs to the existing render loop; no RAF/timers/promises here.
export function createEffectController({ view, reducedMotion = () => false, onFeedback = () => {} }) {
  let disposed = false, notifying = false, current = null, active = null, lastTime = null, generation = 0;
  function read(snapshot) {
    if (!snapshot || !Number.isSafeInteger(snapshot.last_seq) || snapshot.last_seq < 0) throw Error('INVALID_EFFECT_SNAPSHOT');
    const state = Object.freeze({ ...view.project(snapshot.state) });
    return Object.freeze({ seq: snapshot.last_seq, state, key: JSON.stringify(state) });
  }
  function notify(value) {
    notifying = true;
    try { onFeedback(Object.freeze(value)); } catch { /* UI observers cannot change lifecycle. */ }
    finally { notifying = false; }
  }
  function live() {
    if (disposed || notifying) return false;
    if (!view.isAlive()) { dispose(); return false; }
    return true;
  }
  function allowed(next, reset) {
    if (reset || !current) return true;
    if (next.seq < current.seq) return false;
    if (next.seq === current.seq && next.key !== current.key) throw Error('INCONSISTENT_EFFECT_SNAPSHOT');
    return true;
  }
  function settle() {
    active = null;
    if (current) view.sync(current.state);
  }
  function syncFromState(snapshot, { reset = false, generation: expected = generation } = {}) {
    if (!live()) return false;
    if (expected !== generation) return false;
    const next = read(snapshot);
    if (!allowed(next, reset)) return false;
    if (reset) generation++;
    current = next; settle();
    notify({ kind: 'state', message: view.caption(next.state), seq: next.seq });
    return true;
  }
  function play(event, { generation: expected } = {}) {
    if (!live()) return false;
    // Capture this token when subscribing/requesting, not when a late reply lands.
    if (expected !== generation) return false;
    if (!event || typeof event.accepted !== 'boolean' || typeof event.feedback_code !== 'string'
        || !event.action || typeof event.action.type !== 'string') throw Error('INVALID_EFFECT_EVENT');
    const next = read(event);
    if (!allowed(next, false) || (current && next.seq === current.seq)) return false;
    const before = current?.state ?? null;
    // Snapshot always wins immediately; the animation is interruptible decoration.
    current = next; settle();
    if (!reducedMotion()) {
      const plan = view.begin({ before, after: next.state, accepted: event.accepted,
        action: structuredClone(event.action), feedback_code: event.feedback_code });
      if (plan) active = { plan, start: lastTime };
    }
    notify({ kind: event.accepted ? 'success' : 'error', message: view.message(event.feedback_code),
      caption: view.caption(next.state), seq: next.seq });
    return true;
  }
  function update(nowMs) {
    if (!live() || !Number.isFinite(nowMs) || (lastTime !== null && nowMs < lastTime)) return false;
    lastTime = nowMs;
    if (!active) return false;
    if (reducedMotion()) { settle(); return true; }
    if (active.start === null) active.start = nowMs;
    const progress = Math.min(1, Math.max(0, (nowMs - active.start) / active.plan.duration));
    if (progress === 1) settle();
    else view.frame(active.plan, progress, current.state);
    return true;
  }
  function cancel() {
    if (!live()) return false;
    const changed = Boolean(active); settle(); return changed;
  }
  function dispose() {
    if (disposed || notifying) return false;
    disposed = true; active = null; current = null; view.dispose(); return true;
  }
  return Object.freeze({ play, cancel, syncFromState, update, dispose,
    getState: () => Object.freeze({ disposed, active: Boolean(active), lastSeq: current?.seq ?? null, generation }) });
}
