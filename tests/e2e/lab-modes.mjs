import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { initialState, reduce } from '../../public/js/simulation/engine.js';
import { observePreview } from './lab-modes-fixture.mjs';

const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5055';
const checks = [], errors = [], requests = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
const ready = (page) => page.waitForFunction(() => document.querySelector('.sim-workbench')?.getAttribute('aria-busy') === 'false');
const three = (page) => page.locator('[data-mode="3d"]');
const two = (page) => page.locator('[data-mode="2d"]');
async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  return { context, page };
}
async function lab(page) { await page.goto(`${base}/#/lab/onion-epidermis`); await ready(page); }
async function action(page, tool, target) {
  await page.locator(`[data-tool="${tool}"]`).click(); await page.locator(`[data-target="${target}"]`).click(); await ready(page);
}
async function enter(page) {
  await three(page).click();
  await page.waitForFunction(() => document.querySelector('.lab-preview')?.getAttribute('aria-busy') === 'false' && document.querySelector('.lab-preview-canvas canvas'));
  await page.waitForFunction(() => window.__previewRecords.at(-1)?.assets.size === 7);
}
const position = (page) => page.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.toArray());
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const displayed = (page) => page.evaluate(() => ({
  progress: document.querySelector('#lab-progress').value,
  label: document.querySelector('label[for="lab-progress"]').textContent,
  feedback: document.querySelector('.sim-feedback').textContent,
  score: document.querySelector('label[for="lab-progress"]').parentElement.querySelector('.muted').textContent,
  stage: document.querySelector('.slide-stage').textContent,
  hint: document.querySelector('.sim-hint').textContent,
  selection: document.querySelector('.sim-selection').textContent,
}));
async function fullView(page) {
  const result = await page.evaluate(async () => {
    const { THREE } = await import('/vendor/three.js');
    const r = window.__previewRecords.at(-1), b = new THREE.Box3().setFromObject(r.root), points = [];
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) points.push(new THREE.Vector3(x, y, z).project(r.engine.camera).toArray());
    return { points, assets: [...r.assets], overflow: document.documentElement.scrollWidth > innerWidth, ratio: r.renderer.getPixelRatio() };
  });
  assert.equal(result.overflow, false); assert.equal(result.assets.length, 7);
  assert.ok(result.points.every(([x, y, z]) => Math.abs(x) < .95 && Math.abs(y) < .95 && Math.abs(z) < 1));
  assert.ok(result.ratio <= 2);
}
async function cleanup(page, adapterGone = false) {
  await settle(page);
  const state = await page.evaluate(() => ({
    canvas: document.querySelectorAll('.lab-preview-canvas canvas').length,
    listeners: window.__previewListeners.filter((r) => !r.target.closest?.('.lab-view-adapter')).length,
    allListeners: window.__previewListeners.length,
    records: window.__previewRecords.map((r) => ({ frames: r.frames.size, geometryCount: r.geometryCount, geometryDisposals: r.geometryDisposals, materialCount: r.materialCount, materialDisposals: r.materialDisposals, memory: { ...r.renderer.info.memory } })),
  }));
  assert.equal(state.canvas, 0); assert.equal(state.listeners, 0);
  if (adapterGone) assert.equal(state.allListeners, 0);
  for (const r of state.records) {
    assert.equal(r.frames, 0); assert.equal(r.geometryDisposals, r.geometryCount); assert.equal(r.materialDisposals, r.materialCount);
    assert.equal(r.memory.geometries, 0); assert.equal(r.memory.textures, 0);
  }
  return state;
}
await mkdir('test-results', { recursive: true });
let lifecycle;
try {
  const { context, page } = await open(); await observePreview(page);
  await page.goto(`${base}/#/experiments`); await page.locator('.experiment-card').first().waitFor();
  await page.locator('a[href="#/lab/onion-epidermis"]').first().click(); await ready(page);
  assert.equal(await two(page).getAttribute('aria-pressed'), 'true');
  assert.equal(requests.filter((r) => /\/simulation3d\/|\/vendor\/three\.js/.test(r.url)).length, 0);
  await action(page, 'forceps', 'onion');
  await page.locator('[data-tool="onion_sample"]').click();
  const before = await displayed(page);
  await page.evaluate(() => { window.__originalWorkbench = document.querySelector('.sim-workbench'); });
  await page.locator('.simulation-panel').screenshot({ path: 'test-results/lab-modes-2d.png' });
  const networkBefore = requests.length;
  await enter(page); await fullView(page);
  await three(page).hover();
  assert.equal(await three(page).evaluate((e) => getComputedStyle(e).backgroundColor), 'rgb(23, 99, 72)');
  assert.equal(await page.locator('.lab-preview-notice').textContent(), 'Xem trước 3D — thực hành và chấm điểm trong chế độ 2D.');
  await page.locator('.simulation-panel').screenshot({ path: 'test-results/lab-modes-desktop.png' });
  const initial = await position(page), canvas = page.locator('.lab-preview-canvas canvas');
  await canvas.scrollIntoViewIfNeeded(); const b = await canvas.boundingBox();
  await page.mouse.move(b.x + b.width * .45, b.y + b.height * .4); await page.mouse.down();
  await page.mouse.move(b.x + b.width * .7, b.y + b.height * .55, { steps: 10 }); await page.mouse.up();
  assert.notDeepEqual(await position(page), initial);
  const distance = await page.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.length());
  await page.mouse.wheel(0, -350); await settle(page);
  assert.ok(await page.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.length()) < distance);
  await page.locator('[data-camera-reset]').focus(); await page.keyboard.press('Enter');
  assert.deepEqual(await position(page), initial);
  await page.locator('.lab-preview-canvas').focus(); await page.keyboard.press('ArrowLeft'); await settle(page);
  assert.notDeepEqual(await position(page), initial); await page.keyboard.press('+');
  await page.locator('[data-camera-reset]').click(); await fullView(page);
  await page.locator('[data-return-2d]').focus(); await page.keyboard.press('Enter');
  assert.equal(await two(page).evaluate((e) => e === document.activeElement), true);
  assert.deepEqual(await displayed(page), before);
  assert.equal(await page.evaluate(() => window.__originalWorkbench === document.querySelector('.sim-workbench')), true);
  assert.equal(requests.slice(networkBefore).filter((r) => r.method !== 'GET').length, 0);
  check('real BioLab library → 2D action/selection → seven rendered models → mouse/wheel/keyboard/reset → same mounted 2D state');
  for (let i = 0; i < 3; i++) { await enter(page); await two(page).click(); await cleanup(page); }
  await page.evaluate(() => { for (let i = 0; i < 10; i++) { document.querySelector('[data-mode="3d"]').click(); document.querySelector('[data-mode="2d"]').click(); } });
  await settle(page); assert.equal(await page.locator('.lab-preview-canvas canvas').count(), 0);
  await enter(page);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 950 });
    await page.waitForFunction(() => Math.abs(window.__previewRecords.at(-1).engine.camera.aspect - 1) < 1e-5);
    await fullView(page);
    await page.locator('.simulation-panel').screenshot({ path: `test-results/lab-modes-${width}.png` });
  }
  await two(page).click(); await cleanup(page);
  await page.setViewportSize({ width: 1440, height: 1050 });
  // Previously selected sample survives preview; continue the actual 2D flow.
  await page.locator('[data-target="slide"]').click(); await ready(page);
  for (const [tool, target] of [['dropper', 'slide'], ['coverslip', 'slide'], ['prepared_slide', 'microscope']]) await action(page, tool, target);
  await page.locator('[data-focus="coarse"]').click(); await ready(page);
  await page.locator('[data-observe]').click(); await ready(page);
  assert.match((await displayed(page)).score, /100\/100/);
  check('three cycles, rapid repeated clicks, 390/320 full view, unchanged selected tool and completion 100/100');
  await enter(page);
  await page.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click(); await ready(page);
  assert.equal((await displayed(page)).progress, 0); assert.equal(await two(page).getAttribute('aria-pressed'), 'true'); await cleanup(page);
  await enter(page);
  await page.evaluate(() => { location.hash = '#/experiments'; }); await page.locator('.experiment-card').first().waitFor();
  lifecycle = await cleanup(page, true);
  const slugs = await page.locator('.experiment-card a[href^="#/lab/"]').evaluateAll((links) => links.map((e) => e.hash.split('/').at(-1)));
  assert.equal(new Set(slugs).size, 10);
  for (const slug of slugs.filter((s) => s !== 'onion-epidermis')) {
    await page.evaluate((slug) => { location.hash = '#/lab/' + slug; }, slug);
    await page.locator('#app[aria-busy="false"] .simulation-placeholder').waitFor();
    assert.equal(await three(page).count(), 1);
    assert.equal(await two(page).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('.lab-preview-canvas canvas').count(), 0);
  }
  await page.evaluate(() => { location.hash = '#/lab/onion-epidermis'; }); await ready(page);
  assert.equal(await two(page).getAttribute('aria-pressed'), 'true');
  assert.equal(requests.filter((r) => /\/api\/attempts/.test(r.url)).length, 0);
  check('route teardown leaves canvas/RAF/GPU/listeners zero; other nine labs default to mounted 2D with preview available; fresh onion defaults 2D; guest attempt requests zero');
  await context.close();

  // Delay a real dynamic import, leave 3D, reselect, then leave the lab.
  const delayed = await open(); await observePreview(delayed.page);
  const gate = deferred(), started = deferred();
  await delayed.page.route('**/js/simulation3d/views/lab3d-view.js', async (route) => { started.resolve(); await gate.promise; await route.continue(); });
  await lab(delayed.page); await three(delayed.page).click(); await started.promise;
  await two(delayed.page).click(); await three(delayed.page).click();
  await delayed.page.evaluate(() => { location.hash = '#/lab/seed-germination'; });
  await delayed.page.locator('.germination-workbench, .simulation-placeholder').first().waitFor();
  gate.resolve(); await delayed.page.waitForResponse('**/js/simulation3d/views/lab3d-view.js'); await settle(delayed.page);
  assert.equal(await delayed.page.locator('.lab-preview-canvas canvas').count(), 0);
  assert.equal(await delayed.page.evaluate(() => window.__previewRecords.length), 0);
  await delayed.page.evaluate(() => { location.hash = '#/experiments'; });
  await delayed.page.locator('.experiment-card').first().waitFor();
  await cleanup(delayed.page, true); await delayed.context.close();
  check('pending import cancellation across mode changes and leaving lab prevents late engine mount');

  for (const failure of ['import', 'webgl', 'renderer', 'workbench', 'context']) {
    const f = await open(); await observePreview(f.page);
    if (failure === 'import') await f.page.route('**/js/simulation3d/views/lab3d-view.js', (route) => route.abort());
    if (failure === 'webgl') await f.page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return kind === 'webgl2' ? null : get.call(this, kind, ...args); }; });
    if (failure === 'renderer') await f.page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { if (kind === 'webgl2') throw new Error('PRIVATE_RENDERER_FAILURE'); return get.call(this, kind, ...args); }; });
    if (failure === 'workbench') await f.page.route('**/js/simulation3d/experiments/onion-workbench.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'export function createOnionWorkbench() { throw new Error("PRIVATE_WORKBENCH_FAILURE"); }' }));
    await lab(f.page); await action(f.page, 'forceps', 'onion'); const saved = await displayed(f.page);
    if (failure === 'context') {
      await enter(f.page);
      await f.page.evaluate(() => window.__previewRecords.at(-1).renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
    } else await three(f.page).click();
    await f.page.locator('.lab-view-status').filter({ hasText: /thực hành 2D/ }).waitFor();
    assert.equal(await two(f.page).getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await displayed(f.page), saved);
    assert.doesNotMatch(await f.page.locator('.lab-view-status').textContent(), /PRIVATE|Error|stack/);
    if (failure === 'webgl') await f.page.locator('.simulation-panel').screenshot({ path: 'test-results/lab-modes-fallback.png' });
    await cleanup(f.page);
    await action(f.page, 'onion_sample', 'slide'); assert.equal((await displayed(f.page)).progress, 2);
    await f.context.close();
  }
  check('import, no WebGL2, renderer, workbench and native context loss fallback preserve progress and permit next 2D action');

  const mobile = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  await observePreview(mobile.page); await lab(mobile.page); await enter(mobile.page); await fullView(mobile.page);
  const mp = mobile.page, session = await mobile.context.newCDPSession(mp);
  await mp.locator('.lab-preview-canvas').scrollIntoViewIfNeeded();
  const mb = await mp.locator('.lab-preview-canvas canvas').boundingBox(), x = mb.x + mb.width / 2, y = mb.y + mb.height / 2;
  const p = (x, y, id = 0) => ({ x, y, id }), mobileInitial = await position(mp);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x, y)] });
  for (let i = 1; i <= 8; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x + i * 5, y + i * 2)] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notDeepEqual(await position(mp), mobileInitial);
  const mobileDistance = await mp.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.length());
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p(x - 20, y, 0), p(x + 20, y, 1)] });
  for (let i = 1; i <= 7; i++) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p(x - 20 - i * 3, y, 0), p(x + 20 + i * 3, y, 1)] });
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.notEqual(await mp.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.length()), mobileDistance);
  await mp.locator('[data-camera-reset]').tap(); assert.deepEqual(await position(mp), mobileInitial);
  await mp.locator('.simulation-panel').screenshot({ path: 'test-results/lab-modes-mobile.png' });
  await mp.locator('[data-return-2d]').tap(); await cleanup(mp); await mobile.context.close();
  check('native touch rotate/pinch/tap reset/back in mobile Chrome emulation, DPR capped at 2');

  // Student API mock is intentionally in memory, with no DB connection. The
  // real HTTP transport/controller handle sequence, pending state and logout.
  const student = await open(); await observePreview(student.page);
  const id = '0123456789abcdef01234567', calls = [];
  let snapshot = { state: initialState('onion-epidermis', 1), score: null, last_seq: 0, rejected_count: 0 };
  let signedIn = true, hold, actionStarted, failAction = false;
  await student.context.route('**/api/session', (route) => route.fulfill({ json: { user: signedIn ? { id: 'mock-student', role: 'student', display_name: 'Học sinh mô phỏng' } : null, csrf_token: 'offline-mock-token' } }));
  await student.context.route('**/api/auth/logout', (route) => { signedIn = false; return route.fulfill({ json: { user: null, csrf_token: 'offline-logout-token' } }); });
  await student.context.route('**/api/attempts**', async (route) => {
    const request = route.request(), path = new URL(request.url()).pathname;
    calls.push({ method: request.method(), path, body: request.postDataJSON() });
    if (path.endsWith('/actions')) {
      const { action, seq } = request.postDataJSON(); actionStarted?.resolve(); if (hold) await hold.promise;
      if (failAction) { failAction = false; return route.fulfill({ status: 503, json: { error: { code: 'TEMPORARY', message: 'Máy chủ mô phỏng tạm bận.' } } }); }
      assert.equal(seq, snapshot.last_seq + 1);
      const output = reduce(snapshot.state, action);
      snapshot = { state: output.state, last_seq: seq, rejected_count: snapshot.rejected_count + Number(!output.accepted), score: output.state.status === 'completed' ? 100 : null };
      return route.fulfill({ json: { ...snapshot, ...output } });
    }
    if (request.method() === 'POST') return route.fulfill({ json: { id } });
    return route.fulfill({ json: { ...snapshot, experiment_id: 'onion-epidermis', experiment_version: 1 } });
  });
  await lab(student.page); assert.ok(student.page.url().endsWith('/attempt/' + id));
  hold = deferred(); actionStarted = deferred();
  await student.page.locator('[data-tool="forceps"]').click(); await student.page.locator('[data-target="onion"]').click(); await actionStarted.promise;
  await enter(student.page); assert.equal(snapshot.last_seq, 0);
  const mutationsWhilePending = calls.filter((r) => r.method === 'POST').length;
  hold.resolve(); hold = null; await ready(student.page);
  await two(student.page).click(); assert.equal(snapshot.last_seq, 1); assert.equal((await displayed(student.page)).progress, 1);
  assert.equal(calls.filter((r) => r.method === 'POST').length, mutationsWhilePending);
  failAction = true; actionStarted = null;
  await action(student.page, 'onion_sample', 'slide');
  await student.page.locator('.retry-action:not([hidden])').waitFor();
  const failedEnvelope = calls.at(-1).body, savedFailure = await displayed(student.page), countBeforeSwitch = calls.length;
  await enter(student.page); await two(student.page).click();
  assert.deepEqual(await displayed(student.page), savedFailure); assert.equal(calls.length, countBeforeSwitch);
  await student.page.locator('.retry-action').click(); await ready(student.page);
  assert.deepEqual(calls.at(-1).body, failedEnvelope); assert.equal(snapshot.last_seq, 2);
  const savedStudent = structuredClone(snapshot), shownStudent = await displayed(student.page), studentRequests = calls.length;
  for (let i = 0; i < 3; i++) { await enter(student.page); await two(student.page).click(); }
  assert.deepEqual(snapshot, savedStudent); assert.deepEqual(await displayed(student.page), shownStudent); assert.equal(calls.length, studentRequests);
  assert.ok(student.page.url().endsWith('/attempt/' + id));
  await enter(student.page); await student.page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await student.page.waitForURL('**/#/login'); await cleanup(student.page, true);
  assert.equal(calls.filter((r) => r.method === 'POST' && r.path === '/api/attempts').length, 1);
  await student.context.close();
  check('student mock preserves attempt/canonical state/sequence, pending request finishes once, failed action retry unchanged, toggles issue zero requests, logout cleans up');

  assert.deepEqual(errors, []);
  assert.ok(requests.every((r) => new URL(r.url).origin === new URL(base).origin));
  // Final screenshots use the untouched production modules without observers.
  const direct = await open(); await lab(direct.page);
  await action(direct.page, 'forceps', 'onion');
  await direct.page.screenshot({ path: 'test-results/lab-modes-2d-page.png', fullPage: true });
  await three(direct.page).click(); await direct.page.locator('.lab-preview-canvas canvas').waitFor();
  await direct.page.waitForFunction(() => document.querySelector('.lab-preview').getAttribute('aria-busy') === 'false');
  await settle(direct.page);
  assert.equal(await direct.page.locator('.lab-preview-canvas canvas').evaluate((c) => c.getContext('webgl2') instanceof WebGL2RenderingContext), true);
  await direct.page.screenshot({ path: 'test-results/lab-modes-desktop-page.png', fullPage: true });
  await direct.page.setViewportSize({ width: 390, height: 844 }); await settle(direct.page);
  await direct.page.screenshot({ path: 'test-results/lab-modes-mobile-page.png', fullPage: true });
  await direct.context.close();
  check('new-attempt reset cleans preview; untouched production modules render direct lab URL; full BioLab page screenshots saved');
  await writeFile('test-results/lab-modes-results.json', JSON.stringify({ browser: browser.version(), checks, lifecycle, requests, errors, student: { mockOnly: true, calls, snapshot } }, null, 2));
  check('no uncaught page errors, all requests same-origin, full network and lifecycle evidence saved');
} finally { await browser.close(); }
