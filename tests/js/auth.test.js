import test from 'node:test';
import assert from 'node:assert/strict';
import { clearApiSession, fetchSession, postJson, requestJson } from '../../public/js/api.js';
import { renderAuth } from '../../public/js/auth.js';
import { parseRoute } from '../../public/js/router.js';

test('CSRF remains in memory, rotates after auth, and unsafe requests use same origin JSON', async () => {
  clearApiSession();
  const calls = [];
  const fetcher = async (path, options) => {
    calls.push([path, options]);
    return { ok: true, json: async () => path === '/api/session'
      ? { user: null, csrf_token: 'first' } : { user: { id: 'opaque' }, csrf_token: 'rotated' } };
  };
  await postJson('/api/auth/login', { username: 'example', password: 'fixture-only' }, { fetcher });
  await postJson('/api/auth/logout', {}, { fetcher });
  assert.equal(calls.length, 3);
  assert.equal(calls[1][1].headers['X-CSRF-Token'], 'first');
  assert.equal(calls[2][1].headers['X-CSRF-Token'], 'rotated');
  assert.equal(calls[1][1].credentials, 'same-origin');
  assert.equal(calls[1][1].method, 'POST');
  assert.equal(JSON.parse(calls[1][1].body).username, 'example');
});

test('CSRF failure refreshes once without resubmitting a mutation, 401 and network errors stay safe', async () => {
  clearApiSession();
  let writes = 0, reads = 0;
  const fetcher = async (path, options) => {
    if (options.method === 'GET') { reads++; return { ok: true, json: async () => ({ user: null, csrf_token: 'fresh' }) }; }
    writes++;
    return { ok: false, status: 403, json: async () => ({ error: { code: 'CSRF_FAILED', message: 'Phiên không hợp lệ.' } }) };
  };
  await assert.rejects(postJson('/api/auth/logout', {}, { fetcher }), (error) => error.status === 403 && error.code === 'CSRF_FAILED');
  assert.equal(writes, 1); assert.equal(reads, 2);
  await assert.rejects(requestJson('/api/attempts', { fetcher: async () => ({ ok: false, status: 401,
    json: async () => ({ error: { code: 'AUTHENTICATION_REQUIRED', message: 'Vui lòng đăng nhập.' } }) }) }),
    (error) => error.status === 401 && error.code === 'AUTHENTICATION_REQUIRED');
  await assert.rejects(fetchSession({ fetcher: async () => { throw new Error('sensitive upstream details'); } }),
    (error) => !error.message.includes('sensitive'));
});

test('account routes and student-only registration markup are explicit', () => {
  for (const name of ['login', 'register', 'student', 'teacher']) assert.equal(parseRoute(`#/${name}`).name, name);
  const markup = renderAuth('register');
  assert.match(markup, /Đăng ký học sinh/);
  assert.ok(!markup.includes('name="role"'));
  assert.match(markup, /autocomplete="new-password"/);
});
