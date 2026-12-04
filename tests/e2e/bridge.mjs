import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { observeLabController, installBridgeHarness } from './bridge-fixture.mjs';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5064';
const checks = [], errors = [], requests = [], results = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const state = (page) => page.evaluate(() => window.__bridgeHarness.controller.getState());
const idle = (page) => page.waitForFunction(() => { const h = window.__bridgeHarness; return !h.controller.getState().busy && !h.session().getState().effectsActive; });
async function studentMock(page) {
  const local = createLocalTransport('onion-epidermis'), id = '0123456789abcdef01234567', writes = [], logs = new Map();
  let creations = 0, loseNext = false, hold = false, release, released = false;
  const dto = async () => ({ ...await local.getSnapshot(), id, experiment_id: 'onion-epidermis', experiment_version: 1 });
  await page.route('**/api/**', async (route) => {
    const req = route.request(), path = new URL(req.url()).pathname;
    const send = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/session') return send({ user: { id: 'abcdef0123456789abcdef01', username: 'bridge_fixture', display_name: 'Dữ liệu giả', role: 'student' }, csrf_token: 'bridge-csrf-fixture' });
    if (req.method() === 'POST' && path.startsWith('/api/attempts')) assert.equal(req.headers()['x-csrf-token'], 'bridge-csrf-fixture');
    if (path === '/api/attempts' && req.method() === 'POST') { creations++; return send(await dto(), 201); }
    if (path === `/api/attempts/${id}` && req.method() === 'GET') return send(await dto());
    if (path === `/api/attempts/${id}/actions`) {
      const body = req.postDataJSON(); writes.push(body); assert.deepEqual(Object.keys(body).sort(), ['action', 'seq']);
      let response = logs.get(body.seq)?.response;
      if (response) assert.deepEqual(logs.get(body.seq).action, body.action);
      else { response = await local.dispatch(body.action); logs.set(body.seq, { action: body.action, response }); }
      if (hold) { hold = false; if (!released) await new Promise((resolve) => { release = resolve; }); }
      if (loseNext) { loseNext = false; return send({ error: { code: 'STORAGE_UNAVAILABLE', message: 'Mất phản hồi thử nghiệm; hãy thử lại đúng thao tác.' } }, 503); }
      return send(response);
    }
    return route.continue();
  });
  return { writes, logs, creations: () => creations, lose: () => { loseNext = true; }, hold: () => { hold = true; released = false; release = null; }, release: () => { released = true; release?.(); }, dto, id };
}
async function open({ student = false, mobile = false } = {}) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 1000 } : { width: 1280, height: 1100 },
    ...(mobile ? { isMobile: true, hasTouch: true } : {}), reducedMotion: mobile ? 'reduce' : 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico') && !m.text().includes('503')) errors.push(m.text()); });
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  await observeLabController(page); const mock = student ? await studentMock(page) : null;
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor();
  await page.waitForFunction(() => window.__labControllers?.at(-1)?.getState().snapshot);
  await installBridgeHarness(page); return { context, page, mock };
}
async function path(page, index) {
  await idle(page);
  await page.locator('#selection-harness canvas').scrollIntoViewIfNeeded();
  return page.evaluate(async (index) => {
    const b = window.__bridgeHarness, h = window.__selectionHarness, { THREE } = await import('/vendor/three.js');
    const { ONION_SNAP_RULES } = await import('/js/simulation3d/experiments/onion-snap-config.js');
    const r = ONION_SNAP_RULES[index], source = h.content.registry.get(r.sourceId).object, target = h.content.registry.get(r.targetId).object;
    const start = await b.pointFor(r.sourceId), hit = b.session().pick(start.x, start.y);
    const from = source.getObjectByName(`anchor:${r.sourceAnchorId}`).getWorldPosition(new THREE.Vector3());
    const to = target.getObjectByName(`anchor:${r.anchorId}`).localToWorld(new THREE.Vector3(...(r.approachOffset ?? [0, 0, 0])));
    const delta = to.sub(from); delta.y = 0;
    const p = new THREE.Vector3(hit.point.x, hit.point.y, hit.point.z).add(delta).project(h.engine.camera), rect = h.canvas.getBoundingClientRect();
    return { start, end: { x: rect.left + (p.x + 1) * rect.width / 2, y: rect.top + (1 - p.y) * rect.height / 2 } };
  }, index);
}
async function drag(page, index, touch = false) {
  const p = await path(page, index);
  if (touch) {
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...p.start, id: 1 }] });
    for (let i = 1; i <= 10; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.start.x + (p.end.x - p.start.x) * i / 10, y: p.start.y + (p.end.y - p.start.y) * i / 10, id: 1 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await client.detach();
  } else { await page.mouse.move(p.start.x, p.start.y); await page.mouse.down(); await page.mouse.move(p.end.x, p.end.y, { steps: 10 }); await page.mouse.up(); }
}
const seq = (page, value) => page.waitForFunction((value) => window.__bridgeHarness.controller.getState().snapshot.last_seq === value, value);
await mkdir('test-results', { recursive: true });
try {
  const guest = await open(), { page } = guest; const marker = requests.length;
  const microscope = await page.evaluate(() => window.__bridgeHarness.pointFor('microscope'));
  await page.mouse.click(microscope.x, microscope.y); assert.equal((await state(page)).snapshot.last_seq, 0);
  await drag(page, 2); await seq(page, 1); assert.equal((await state(page)).snapshot.rejected_count, 1); assert.equal((await state(page)).snapshot.state.data.step, 0);
  for (let i = 0; i < 5; i++) { await drag(page, i); await seq(page, i + 2); }
  await page.locator('[data-bridge=coarse]').click(); await seq(page, 7);
  await page.locator('[data-bridge=observe]').click(); await seq(page, 8);
  const completed = (await state(page)).snapshot;
  assert.equal(completed.state.status, 'completed'); assert.equal(completed.score, 95);
  assert.match(await page.locator('.slide-stage').textContent(), /Đã đặt lên kính/);
  assert.match(await page.locator('.scope-caption').textContent(), /Đã lấy nét/);
  assert.equal(await page.locator('#lab-progress').getAttribute('value'), '6');
  assert.deepEqual(requests.slice(marker), []);
  await page.screenshot({ path: 'test-results/bridge-guest-desktop.png' });
  check('real guest native mouse snap→existing2D controller/local reducer; rejection consumes sequence1, five accepted pairs+focus/observe complete95; 2D step/caption/score agree; zero IO');
  await page.locator('[data-bridge="2d"]').click(); await page.locator('[data-bridge="3d"]').click();
  assert.deepEqual((await state(page)).snapshot, completed);
  await page.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click();
  await page.waitForFunction(() => window.__bridgeHarness.controller.getState().snapshot?.last_seq === 0);
  assert.equal(await page.evaluate(() => window.__selectionHarness.content.registry.get('onion-sample').object.visible), false);
  await page.evaluate(() => { location.hash = '#/experiments'; });
  await page.waitForFunction(() => window.__bridgeHarness.session().getState().disposed);
  const cleanup = await page.evaluate(() => {
    const b = window.__bridgeHarness, h = window.__selectionHarness;
    return { listeners: b.listeners.length + h.listeners.length, sessionListeners: b.listeners.map((r) => [r[1], r[2].name, r[3]]),
      selectionListeners: h.listeners.map((r) => [r.type, r.fn.name]), frames: h.frames.size, canvas: h.section.querySelectorAll('canvas').length,
      resources: b.resources.size, counts: b.counts, owner: h.counts, expected: h.expected, memory: h.renderer.info.memory, stable: h.materialsStable() };
  });
  assert.equal(cleanup.listeners + cleanup.frames + cleanup.canvas, 0, JSON.stringify(cleanup)); assert.equal(cleanup.resources, cleanup.counts.geometry); assert.equal(cleanup.resources, cleanup.counts.material);
  assert.equal(cleanup.owner.modelGeometryDisposals, cleanup.expected.geometry); assert.equal(cleanup.owner.modelMaterialDisposals, cleanup.expected.materials);
  assert.equal(cleanup.memory.geometries, 0); assert.equal(cleanup.stable, true); results.push({ mode: 'guest', completed, cleanup });
  check('same controller retained through mode changes; existing guest reset rebuilds canonical scene without action; route cleanup subscribers/listeners/RAF/canvas/own GPU0');
  await guest.context.close();

  const student = await open({ student: true }), sp = student.page, mock = student.mock;
  mock.lose(); await drag(sp, 0);
  await sp.locator('.retry-action').waitFor({ state: 'visible' });
  assert.equal(mock.writes.length, 1); assert.equal((await state(sp)).snapshot.last_seq, 0);
  assert.equal(await sp.evaluate(() => window.__bridgeHarness.session().getSnapState().intent), null);
  await sp.locator('.retry-action').click(); await seq(sp, 1);
  assert.equal(mock.logs.size, 1); assert.deepEqual(mock.writes[0], mock.writes[1]);
  mock.hold(); await drag(sp, 1);
  assert.equal((await state(sp)).busy, true, JSON.stringify(await sp.evaluate(() => {
    const b = window.__bridgeHarness, h = window.__selectionHarness;
    return { controller: b.controller.getState(), session: b.session().getState(), selection: b.session().getSelectionState(),
      snap: b.session().getSnapState(), changes: b.changes.slice(-5), positions: [...h.content.registry].map(([id, e]) => [id, e.object.position.toArray()]) };
  })));
  await sp.waitForFunction(() => window.__bridgeHarness.controller.getState().busy);
  await sp.locator('[data-bridge="2d"]').click(); await sp.locator('[data-bridge="3d"]').click();
  mock.release(); await seq(sp, 2); assert.equal((await state(sp)).snapshot.state.data.step, 2);
  assert.equal(mock.creations(), 1); assert.equal(mock.logs.size, 2);
  assert.equal(await sp.evaluate(() => window.__bridgeHarness.session().getState().effectsActive), false);
  await sp.locator('#selection-harness').screenshot({ path: 'test-results/bridge-student-mock.png' });
  await sp.reload(); await sp.locator('.sim-workbench').waitFor(); await sp.waitForFunction(() => window.__labControllers?.at(-1)?.getState().snapshot);
  await installBridgeHarness(sp); assert.equal((await state(sp)).snapshot.state.data.step, 2); assert.equal(mock.creations(), 1);
  results.push({ mode: 'student-protocol-mock', attempts: mock.creations(), writes: mock.writes, logs: [...mock.logs], snapshot: (await state(sp)).snapshot });
  check('student real HTTP transport/API helper with protocol mock: CSRF header, lost-response explicit exact retry, unique sequence records, mode switch mid-request and reload resume same attempt; no real Atlas claim');
  await student.context.close();

  const mobile = await open({ mobile: true }), mp = mobile.page;
  await drag(mp, 0, true); await seq(mp, 1); assert.equal((await state(mp)).snapshot.state.data.step, 1);
  await mp.locator('#selection-harness').screenshot({ path: 'test-results/bridge-mobile.png' });
  await mp.evaluate(() => { const h = window.__selectionHarness; h.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await mp.waitForFunction(() => window.__bridgeHarness.session().getState().disposed);
  assert.equal((await state(mp)).snapshot.last_seq, 1);
  assert.equal(await mp.evaluate(() => window.__bridgeHarness.listeners.length + window.__selectionHarness.frames.size), 0);
  check('native touch snap drives real guest pipeline; actual context loss disposes3D session and preserves shared2D progress');
  await mobile.context.close(); assert.deepEqual(errors, []);
  console.log(JSON.stringify({ checks: checks.length, requests: requests.length, errors: errors.length }));
} finally {
  await writeFile('test-results/bridge-results.json', JSON.stringify({ checks, errors, requests, results }, null, 2)); await browser.close();
}
