import { getJson, postJson, ApiError } from '../api.js';

const copy = (value) => structuredClone(value);
const subset = ({ state, score, last_seq, rejected_count }) => ({ state, score, last_seq, rejected_count });

export function createHttpTransport(attemptId, { getter = getJson, poster = postJson,
  experimentId, version = 1, timeoutMs = 12000 } = {}) {
  if (typeof attemptId !== 'string' || !/^[0-9a-f]{24}$/.test(attemptId)) throw new ApiError('ID lượt thực hành không hợp lệ.', 400, 'INVALID_ID');
  const path = `/api/attempts/${attemptId}`;
  const lifetime = new AbortController();
  let snapshot, pending = null, disposed = false, fatal = false, sending = false;
  const options = () => ({ signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(timeoutMs)]) });
  function failed(error) {
    if (disposed) throw error;
    error.fatal = ['INCONSISTENT_ATTEMPT', 'UNSUPPORTED_EXPERIMENT'].includes(error.code) || [401, 403, 404].includes(error.status);
    error.retryable = !error.fatal && (!error.status || error.status >= 500);
    fatal = error.fatal;
    return error;
  }
  async function getSnapshot({ force = false } = {}) {
    if (disposed) throw new DOMException('Disposed', 'AbortError');
    if (snapshot && !force) return copy(snapshot);
    try {
      const data = await getter(path, options());
      if ((experimentId && data.experiment_id !== experimentId) || data.experiment_version !== version) {
        throw new ApiError('Lượt thực hành không khớp thí nghiệm/phiên bản.', 409, 'UNSUPPORTED_EXPERIMENT');
      }
      snapshot = copy(subset(data));
      return copy(snapshot);
    } catch (error) { throw failed(error); }
  }
  async function send() {
    if (sending || disposed || fatal) throw new ApiError('Chưa thể gửi thao tác.', 409, 'ACTION_BLOCKED');
    sending = true;
    try {
      const response = await poster(path + '/actions', copy(pending), options());
      snapshot = copy(subset(response)); pending = null;
      return copy(response);
    } catch (original) {
      const error = failed(original);
      if (error.status === 409) {
        pending = null;
        try { error.snapshot = await getSnapshot({ force: true }); }
        catch (syncError) { throw syncError; }
      } else if (!error.retryable) pending = null;
      throw error;
    } finally { sending = false; }
  }
  return {
    getSnapshot,
    async dispatch(action) {
      if (pending) throw new ApiError('Hãy thử lại thao tác đang chờ trước khi tiếp tục.', 409, 'RETRY_REQUIRED');
      await getSnapshot();
      pending = { seq: snapshot.last_seq + 1, action: copy(action) };
      return send();
    },
    async retry() {
      if (!pending) return getSnapshot({ force: true });
      return send();
    },
    canRetry: () => pending !== null,
    dispose() { disposed = true; lifetime.abort(); },
  };
}
