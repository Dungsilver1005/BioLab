import { initialState, reduce, clone } from './engine.js';

export function createLocalTransport(experimentId, version = 1) {
  let snapshot = { state: initialState(experimentId, version), score: null, last_seq: 0, rejected_count: 0 };
  let disposed = false;
  function active() {
    if (disposed) throw Object.assign(new Error('TRANSPORT_DISPOSED'), { code: 'TRANSPORT_DISPOSED' });
  }
  return {
    async getSnapshot() { active(); return clone(snapshot); },
    async dispatch(action) {
      active();
      const output = reduce(snapshot.state, action);
      const rejected = snapshot.rejected_count + Number(!output.accepted);
      snapshot = { state: output.state, last_seq: snapshot.last_seq + 1, rejected_count: rejected,
        score: output.state.status === 'completed' ? Math.max(0, 100 - 5 * rejected) : null };
      return clone({ ...output, ...snapshot });
    },
    dispose() { disposed = true; },
  };
}
