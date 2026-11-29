export class ApiError extends Error {
  constructor(message, status = 0, code = 'NETWORK_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let csrfToken = '';
let authEnabled = true;
export function authIsEnabled() { return authEnabled; }
export function clearApiSession() { csrfToken = ''; }

export async function requestJson(path, { signal, fetcher = globalThis.fetch, method = 'GET', body } = {}) {
  if (!/^\/api\//.test(path) || path.includes('\\')) throw new ApiError('Đường dẫn API không hợp lệ.');
  let response;
  try {
    const headers = { Accept: 'application/json' };
    if (method !== 'GET') { headers['Content-Type'] = 'application/json'; headers['X-CSRF-Token'] = csrfToken; }
    response = await fetcher(path, { signal, method, credentials: 'same-origin', headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Không thể kết nối. Kiểm tra mạng rồi thử lại.');
  }
  let data;
  try { data = await response.json(); } catch { /* A non-JSON error never exposes its raw body. */ }
  if (!response.ok) {
    const code = typeof data?.error?.code === 'string' ? data.error.code : 'HTTP_ERROR';
    const message = typeof data?.error?.message === 'string' ? data.error.message
      : response.status === 404 ? 'Không tìm thấy thí nghiệm này.' : 'Không thể tải nội dung. Vui lòng thử lại.';
    const error = new ApiError(message, response.status, code);
    error.authDisabled = response.headers?.get('X-BioLab-Auth') === 'disabled';
    throw error;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError('Nội dung nhận được không hợp lệ. Vui lòng thử lại.', response.status, 'INVALID_RESPONSE');
  if (typeof data.csrf_token === 'string') csrfToken = data.csrf_token;
  if (path === '/api/session') authEnabled = response.headers?.get('X-BioLab-Auth') !== 'disabled';
  return data;
}

export function getJson(path, options) { return requestJson(path, options); }
export function fetchSession(options) { return getJson('/api/session', options); }
export async function postJson(path, body, options = {}) {
  if (!csrfToken) await fetchSession(options);
  try { return await requestJson(path, { ...options, method: 'POST', body }); }
  catch (error) {
    if (error.status === 403 && error.code === 'CSRF_FAILED') {
      try { await fetchSession(options); } catch { /* The original request is never resubmitted. */ }
    }
    throw error;
  }
}

export async function getExperiments(options) {
  const data = await getJson('/api/experiments', options);
  if (!Array.isArray(data.experiments)) throw new ApiError('Danh mục nhận được không hợp lệ.');
  return data.experiments;
}

export function getExperiment(id, options) {
  return getJson(`/api/experiments/${encodeURIComponent(id)}`, options);
}

export async function startAttempt(experimentId, options) {
  try { return await postJson('/api/attempts', { experiment_id: experimentId }, options); }
  catch (error) { error.creationUnknown = !error.status || error.status >= 500; throw error; }
}
export async function getAttempts({ limit = 10, offset = 0, experimentId, ...options } = {}) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (experimentId) query.set('experiment_id', experimentId);
  const data = await getJson(`/api/attempts?${query}`, options);
  if (!Array.isArray(data.attempts)) throw new ApiError('Lịch sử nhận được không hợp lệ.', 0, 'INVALID_RESPONSE');
  return data;
}
