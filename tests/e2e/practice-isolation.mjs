import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { observePreview } from './lab-modes-fixture.mjs';
import { observeLabController } from './bridge-fixture.mjs';
import { installPracticeStudentMock } from './onion-practice-fixture.mjs';
import { plans } from './remaining-practice-plans.mjs';
import { state, settle, enter, input, perform } from './remaining-practice-helpers.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, channel: 'chrome' }), base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5069';
const results = [];
async function cleanup(p) {
  const data = await p.evaluate(() => ({ listeners: window.__previewListeners.length, controllers: window.__labControllers.map((c) => c.getState().destroyed),
    resources: window.__previewRecords.map((r) => ({ frames: r.frames.size, geometry: [r.geometryCount, r.geometryDisposals], material: [r.materialCount, r.materialDisposals], memory: r.renderer.info.memory.geometries })) }));
  assert.equal(data.listeners, 0); assert.ok(data.controllers.every(Boolean));
  for (const r of data.resources) { assert.equal(r.frames, 0); assert.equal(r.geometry[0], r.geometry[1]); assert.equal(r.material[0], r.material[1]); assert.equal(r.memory, 0); }
}
await mkdir('test-results', { recursive: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } }), p = await context.newPage(), errors = [], loaded = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('request', (r) => loaded.push(r.url()));
  await observePreview(p); await observeLabController(p);
  let first = true;
  for (const [id, plan] of Object.entries(plans)) {
    if (first) { await p.goto(`${base}/#/lab/${id}`); first = false; }
    else await p.evaluate((id) => { location.hash = `#/lab/${id}`; }, id);
    await p.waitForFunction((id) => window.__labControllers?.at(-1).getState().experimentId === id && window.__labControllers.at(-1).getState().snapshot, id);
    assert.equal((await state(p)).last_seq, 0); await enter(p);
    const current = await p.evaluate(() => window.__previewRecords.at(-1).root.userData.experimentId); assert.equal(current, id);
    await perform(p, plan, plan.happy[0], false); const snapshot = await state(p);
    await p.locator('.practice-canvas canvas').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('+');
    await p.locator('[data-practice-camera-reset]').click(); assert.deepEqual(await state(p), snapshot);
    await p.locator('[data-mode="2d"]').click(); assert.deepEqual(await state(p), snapshot);
    await enter(p); assert.deepEqual(await state(p), snapshot);
  }
  await p.goBack(); await p.waitForFunction(() => window.__labControllers.at(-1).getState().experimentId === 'dna-complement');
  assert.equal((await state(p)).last_seq, 0); await enter(p);
  await p.goForward(); await p.waitForFunction(() => window.__labControllers.at(-1).getState().experimentId === 'mitosis-model');
  assert.equal((await state(p)).last_seq, 0); await enter(p);
  await p.evaluate(() => { location.hash = '#/experiments'; }); await p.locator('#cards').waitFor(); await cleanup(p); assert.deepEqual(errors, []);
  assert.equal(loaded.filter((url) => url.includes('/onion-practice-view.js')).length, 0, 'No unused pilot practice asset loads');
  results.push({ check: 'nine sequential routes/back/forward/camera/remount/isolation/cleanup', errors }); await context.close();
  console.log('PASS nine sequential labs isolate state, lazy scenes, back/forward, camera and cleanup');

  for (const [id, plan] of Object.entries(plans)) {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' }), page = await c.newPage(), failures = [];
    page.on('pageerror', (e) => failures.push(e.message));
    const expectedDiagnostics = [];
    page.on('console', (m) => {
      if (m.type() !== 'error' || m.text().includes('503') || m.location().url.endsWith('/favicon.ico')) return;
      if (m.text().startsWith('[BioLab 3D] practice runtime (WEBGL_CONTEXT_LOST)')) expectedDiagnostics.push(m.text());
      else failures.push(m.text());
    });
    await observePreview(page); await observeLabController(page);
    const mock = await installPracticeStudentMock(page, id);
    await page.goto(`${base}/#/lab/${id}`); await page.locator('.sim-workbench').waitFor(); await enter(page);
    mock.hold(); mock.lose(); await input(page, plan, plan.happy[0], false);
    await page.waitForFunction(() => window.__labControllers.at(-1).getState().busy);
    await page.locator('[data-mode="2d"]').click(); await enter(page); mock.release();
    await page.locator('.retry-action:visible').waitFor(); assert.equal((await state(page)).last_seq, 0);
    await page.locator('.retry-action').click(); await page.waitForFunction(() => window.__labControllers.at(-1).getState().snapshot.last_seq === 1);
    assert.equal(mock.attempts.size, 1); assert.equal(mock.writes.length, 2); assert.deepEqual(mock.writes[0], mock.writes[1]);
    assert.equal([...mock.attempts.values()][0].logs.size, 1); const confirmed = await state(page);
    await page.evaluate(() => window.__previewRecords.at(-1).renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
    await page.locator('.simulation-placeholder:not([hidden])').waitFor(); assert.deepEqual(await state(page), confirmed);
    await perform(page, plan, plan.happy[1], false, '2d');
    await page.evaluate(() => { location.hash = '#/experiments'; }); await page.locator('#cards').waitFor(); await cleanup(page); assert.deepEqual(failures, []);
    assert.equal(expectedDiagnostics.length, 1);
    results.push({ id, check: 'student protocol mock: pending modes/exact retry/one log/contextloss/2D continuation', atlas: 'NOT RUN', expectedDiagnostics });
    await c.close(); console.log(`PASS ${id} protocol mock exact retry/one log/pending modes/contextloss/2D/cleanup`);

    const f = await browser.newContext(), fp = await f.newPage(), diagnostics = [];
    fp.on('pageerror', (e) => diagnostics.push(e.message));
    fp.on('requestfailed', (r) => diagnostics.push(`${r.url()}: ${r.failure()?.errorText}`));
    await observeLabController(fp);
    await fp.route(`**/js/simulation3d/experiments/${plan.module}-practice.js`, (route) => route.fulfill({ status: 503, body: 'fixture asset failure' }));
    await fp.goto(`${base}/#/lab/${id}`);
    try { await fp.locator('.sim-workbench').waitFor(); }
    catch (error) { console.error('ASSET PAGE DIAGNOSTICS', id, diagnostics, await fp.locator('body').innerText()); throw error; }
    await fp.locator('[data-mode=practice]').click();
    await fp.locator('.lab-view-status:not([hidden])').waitFor(); assert.match(await fp.locator('.lab-view-status').textContent(), /thực hành 2D/);
    assert.equal(await fp.locator('.practice-canvas canvas').count(), 0); assert.equal((await state(fp)).last_seq, 0);
    await perform(fp, plan, plan.happy[0], false, '2d'); await f.close(); console.log(`PASS ${id} asset failure safely returns2D and continues`);
    await writeFile('test-results/p08-isolation-results.json', JSON.stringify({ browser: browser.version(), results }, null, 2));
  }
} finally { await browser.close(); }
