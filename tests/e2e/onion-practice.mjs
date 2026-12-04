import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { observePreview } from './lab-modes-fixture.mjs';
import { observeLabController } from './bridge-fixture.mjs';
import { installPracticeStudentMock, practiceDragPath } from './onion-practice-fixture.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5065';
const checks = [], errors = [], expectedErrors = [], requests = [], results = [];
const check = (name) => { checks.push(name); console.log('PASS ' + name); };
const state = (page) => page.evaluate(() => window.__labControllers.at(-1).getState());
const seq = (page, n) => page.waitForFunction((n) => window.__labControllers.at(-1).getState().snapshot?.last_seq === n, n);
const ready = (page) => page.waitForFunction(() => window.__labControllers?.at(-1)?.getState().snapshot && !window.__labControllers.at(-1).getState().busy);
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
async function open({ mobile = false, student = false, failure = false } = {}) {
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 1000 } : { width: 1440, height: 1100 }, ...(mobile ? { isMobile: true, hasTouch: true } : {}), reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('request', (r) => requests.push({ url: r.url(), method: r.method() }));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() !== 'error' || m.location().url.endsWith('/favicon.ico')) return;
    if ((student && m.text().includes('503')) || failure
      || (mobile && m.text().startsWith('[BioLab 3D] practice runtime (WEBGL_CONTEXT_LOST)'))) expectedErrors.push(m.text()); else errors.push(m.text());
  });
  await observeLabController(page); await observePreview(page);
  const mock = student ? await installPracticeStudentMock(page) : null;
  await page.goto(`${base}/#/lab/onion-epidermis`); await page.locator('.sim-workbench').waitFor(); await ready(page);
  return { context, page, mock };
}
async function enter(page) {
  await page.locator('[data-mode=practice]').click();
  await page.locator('.practice-canvas canvas').waitFor();
  await page.waitForFunction(() => document.querySelector('.lab-practice')?.getAttribute('aria-busy') === 'false'); await settle(page);
}
async function drag(page, index, { touch = false, wrong = false } = {}) {
  const p = await practiceDragPath(page, index, { wrong });
  if (touch) {
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...p.start, id: 1 }] });
    for (let i = 1; i <= 10; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p.start.x + (p.end.x - p.start.x) * i / 10, y: p.start.y + (p.end.y - p.start.y) * i / 10, id: 1 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await client.detach();
  } else { await page.mouse.move(p.start.x, p.start.y); await page.mouse.down(); await page.mouse.move(p.end.x, p.end.y, { steps: 10 }); await page.mouse.up(); }
  await settle(page);
}
async function finish(page, expected = 7, touch = false, highPower = false) {
  for (let i = 0; i < 5; i++) { await drag(page, i, { touch }); await seq(page, expected - 6 + i); }
  await page.locator('[data-practice-focus=coarse]').click(); await seq(page, expected - 1);
  if (highPower) {
    await page.locator('[data-practice-objective="10"]').click(); await seq(page, expected);
    await page.locator('[data-practice-focus=fine]').click(); await seq(page, expected + 1);
    await page.locator('[data-practice-objective="40"]').click(); await seq(page, expected + 2);
    await page.locator('[data-practice-focus=fine]').click(); await seq(page, expected + 3);
  }
  await page.locator('[data-practice-observe]').click(); await seq(page, expected + (highPower ? 4 : 0));
  assert.equal((await state(page)).snapshot.state.status, 'completed');
}
async function cleanup(page, afterRoute = false) {
  const data = await page.evaluate(() => ({ canvas: document.querySelectorAll('.practice-canvas canvas,.lab-preview-canvas canvas').length,
    listeners: window.__previewListeners.filter((r) => !r.target.closest?.('.lab-view-adapter')).length,
    totalListeners: window.__previewListeners.length,
    records: window.__previewRecords.map((r) => ({ frames: r.frames.size, geometry: [r.geometryCount, r.geometryDisposals], material: [r.materialCount, r.materialDisposals], memory: { ...r.renderer.info.memory } })) }));
  assert.equal(data.canvas, 0); assert.equal(afterRoute ? data.totalListeners : data.listeners, 0);
  for (const r of data.records) { assert.equal(r.frames, 0); assert.equal(r.geometry[0], r.geometry[1]); assert.equal(r.material[0], r.material[1]); assert.equal(r.memory.geometries, 0); }
  return data;
}
await mkdir('test-results', { recursive: true });
try {
  const guest = await open(), p = guest.page;
  assert.equal(requests.filter((r) => /simulation3d|vendor\/three/.test(r.url)).length, 0);
  assert.equal(await p.locator('[data-mode=practice]').count(), 1);
  await enter(p); const networkStart = requests.length;
  await p.locator('.practice-canvas canvas').focus(); await p.keyboard.press('ArrowRight');
  assert.equal((await state(p)).snapshot.last_seq, 0);
  await drag(p, 2, { wrong: true }); assert.equal((await state(p)).snapshot.last_seq, 0);
  assert.match(await p.locator('.practice-snap').textContent(), /Chưa gắn được/);
  await drag(p, 2); await seq(p, 1); assert.equal((await state(p)).snapshot.rejected_count, 1);
  assert.match(await p.locator('.practice-feedback').textContent(), /chưa đúng bước/);
  await finish(p, 8); const score95 = (await state(p)).snapshot; assert.equal(score95.score, 95);
  assert.match(await p.locator('.practice-scope-caption').textContent(), /4×.*40×.*Đã lấy nét/);
  assert.equal(await p.locator('.practice-observation canvas').evaluate((c) => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v)), true);
  assert.deepEqual(requests.slice(networkStart), []);
  await p.screenshot({ path: 'test-results/practice-guest-desktop.png' });
  await p.locator('[data-practice-return-2d]').click(); await cleanup(p);
  assert.deepEqual((await state(p)).snapshot, score95);
  await p.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click(); await seq(p, 0);
  // Same wrong+valid scenario through native 2D controls must match the3D outcome.
  for (const [tool, target] of [['dropper','slide'], ['forceps','onion'], ['onion_sample','slide'], ['dropper','slide'], ['coverslip','slide'], ['prepared_slide','microscope']]) {
    await p.locator(`[data-tool=${tool}]`).click(); await p.locator(`[data-target=${target}]`).click(); await ready(p);
  }
  await p.locator('[data-focus=coarse]').click(); await ready(p); await p.locator('[data-observe]').click(); await ready(p);
  assert.deepEqual((await state(p)).snapshot, score95);
  await p.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click(); await seq(p, 0); await enter(p); await finish(p, 7, false, true);
  assert.equal((await state(p)).snapshot.score, 100);
  assert.match(await p.locator('.practice-scope-caption').textContent(), /40×.*400×.*Đã lấy nét/);
  check('public pilot practice mode lazy-loads; native wrong geometry has no action, wrong order rejects; full3D95 equals same2D sequence; reset and happy path100; real scope drawing; zero guest IO');

  for (let i = 0; i < 3; i++) { await p.locator('[data-mode="2d"]').click(); await enter(p); }
  await p.setViewportSize({ width: 1000, height: 900 });
  await p.locator('.practice-canvas canvas').scrollIntoViewIfNeeded();
  const initialCamera = await p.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.toArray());
  await p.locator('.practice-canvas canvas').focus(); await p.keyboard.press('ArrowLeft');
  assert.notDeepEqual(await p.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.toArray()), initialCamera);
  await p.locator('[data-practice-camera-reset]').click();
  assert.deepEqual(await p.evaluate(() => window.__previewRecords.at(-1).engine.camera.position.toArray()), initialCamera);
  await p.locator('[data-mode="3d"]').click(); await p.locator('.lab-preview-canvas canvas').waitFor();
  assert.equal(await p.locator('.practice-canvas canvas').count(), 0); assert.equal((await state(p)).snapshot.score, 100);
  await p.locator('[data-mode="2d"]').click(); await cleanup(p);
  await p.evaluate(() => { location.hash = '#/lab/photosynthesis-light'; }); await p.locator('.sim-workbench').waitFor();
  assert.equal(await p.locator('[data-mode=practice]').count(), 1);
  await p.evaluate(() => { location.hash = '#/experiments'; }); await p.locator('.experiment-card').first().waitFor();
  results.push({ mode: 'guest', score95, cleanup: await cleanup(p, true) }); await guest.context.close();
  check('practice/preview/2D mode cycles retain state; keyboard camera/reset/resize work; route cleanup releases models/listeners/RAF/GPU; other lab also offers practice');

  const student = await open({ student: true }), sp = student.page, mock = student.mock;
  await enter(sp); mock.lose(); await drag(sp, 0); await sp.locator('.retry-action:not([hidden])').waitFor();
  assert.equal(mock.writes.length, 1); await sp.locator('.retry-action').click(); await seq(sp, 1);
  assert.deepEqual(mock.writes[0], mock.writes[1]);
  mock.hold(); await drag(sp, 1); await sp.waitForFunction(() => window.__labControllers.at(-1).getState().busy);
  const attemptUrl = sp.url(); await sp.locator('[data-mode="2d"]').click(); await enter(sp); mock.release(); await seq(sp, 2);
  assert.equal(sp.url(), attemptUrl); assert.equal(mock.attempts.size, 1);
  await sp.reload(); await sp.locator('.sim-workbench').waitFor(); await ready(sp); await enter(sp);
  assert.equal((await state(sp)).snapshot.state.data.step, 2);
  for (let i = 2; i < 5; i++) { await drag(sp, i); await seq(sp, i + 1); }
  await sp.locator('[data-practice-focus=coarse]').click(); await seq(sp, 6);
  await sp.locator('[data-practice-observe]').click(); await seq(sp, 7);
  assert.equal((await state(sp)).snapshot.score, 100); assert.equal([...mock.attempts.values()][0].logs.size, 7);
  await sp.screenshot({ path: 'test-results/practice-student-mock.png' });
  await sp.getByRole('link', { name: 'Lịch sử thực hành của tôi', exact: true }).click(); await sp.locator('[data-history] table').waitFor();
  assert.match(await sp.locator('[data-history]').textContent(), /100/);
  await sp.getByRole('link', { name: 'Xem kết quả', exact: true }).click(); await sp.locator('.sim-workbench').waitFor(); await ready(sp); await enter(sp);
  assert.equal((await state(sp)).snapshot.state.status, 'completed'); assert.equal(mock.attempts.size, 1);
  await sp.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click();
  await sp.waitForFunction(() => window.__labControllers.at(-1).getState().snapshot?.last_seq === 0);
  assert.equal(mock.attempts.size, 2); assert.equal((await state(sp)).snapshot.state.data.step, 0);
  await sp.getByRole('button', { name: 'Đăng xuất', exact: true }).click(); await sp.waitForURL('**/#/login');
  results.push({ mode: 'student-protocol-mock-only', attempts: mock.attempts.size, writes: mock.writes, cleanup: await cleanup(sp, true) });
  await student.context.close();
  check('student protocol mock: real HTTP/CSRF/exact retry, pending mode switch, mid-run reload/resume, complete100/history, new attempt and logout; no duplicate log/attempt from mode');

  const mobile = await open({ mobile: true }), mp = mobile.page; await enter(mp); await finish(mp, 7, true);
  assert.equal((await state(mp)).snapshot.score, 100);
  await mp.locator('.practice-canvas').scrollIntoViewIfNeeded();
  await mp.screenshot({ path: 'test-results/practice-mobile.png' });
  await mp.locator('.practice-observation').screenshot({ path: 'test-results/practice-mobile-observation.png' });
  await mp.setViewportSize({ width: 320, height: 900 }); await settle(mp);
  assert.equal(await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await mp.evaluate(() => window.__previewRecords.at(-1).renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
  await mp.waitForFunction(() => document.querySelector('[data-mode="2d"]').getAttribute('aria-pressed') === 'true');
  assert.equal((await state(mp)).snapshot.score, 100); await cleanup(mp); await mobile.context.close();
  check('native mobile touch full path100, observation/controls390/320 no overflow, real context loss returns2D preserving completion');

  for (const kind of ['import','webgl','factory']) {
    const f = await open({ failure: true }), fp = f.page;
    if (kind === 'import') await fp.route('**/js/simulation3d/views/onion-practice-view.js', (r) => r.abort());
    if (kind === 'webgl') await fp.evaluate(() => { const old = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return kind === 'webgl2' ? null : old.call(this, kind, ...args); }; });
    if (kind === 'factory') await fp.route('**/js/simulation3d/views/onion-practice-view.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'export function mountPracticeView(){throw Error("PRIVATE_FAILURE");}' }));
    await fp.locator('[data-tool=forceps]').click(); await fp.locator('[data-target=onion]').click(); await seq(fp, 1);
    await fp.locator('[data-mode=practice]').click(); await fp.locator('.lab-view-status:not([hidden])').waitFor();
    await fp.waitForFunction(() => document.querySelector('[data-mode="2d"]').getAttribute('aria-pressed') === 'true');
    assert.match(await fp.locator('.lab-view-status').textContent(), /thực hành 2D/); assert.doesNotMatch(await fp.locator('.lab-view-status').textContent(), /PRIVATE_FAILURE/);
    await fp.locator('[data-tool=onion_sample]').click(); await fp.locator('[data-target=slide]').click(); await seq(fp, 2);
    await cleanup(fp); await f.context.close();
  }
  check('practice import/noWebGL/factory failures cleanly return2D with safe Vietnamese status; next real2D action continues');
  assert.deepEqual(errors, []); console.log(JSON.stringify({ checks: checks.length, requests: requests.length, errors: errors.length, persistence: 'NOT RUN: offline by user choice' }));
} finally {
  await writeFile('test-results/onion-practice-results.json', JSON.stringify({ browser: browser.version(), checks, errors, expectedErrors, requests, results, persistence: 'NOT RUN: offline by user choice' }, null, 2));
  await browser.close();
}
