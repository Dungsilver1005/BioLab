import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { observePreview } from './lab-modes-fixture.mjs';
import { observeLabController } from './bridge-fixture.mjs';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';
import { plans } from './remaining-practice-plans.mjs';
import { state, settle, enter, drag, perform } from './remaining-practice-helpers.mjs';

const { chromium } = await import(process.env.BIOLAB_PLAYWRIGHT_MODULE ? pathToFileURL(process.env.BIOLAB_PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5069', results = [];
const selected = process.argv.slice(2);
await mkdir('test-results', { recursive: true });
try {
  for (const [id, plan] of Object.entries(plans).filter(([id]) => !selected.length || selected.includes(id))) {
    for (const touch of [false, true]) {
      const context = await browser.newContext({ viewport: touch ? { width: 390, height: 1000 } : { width: 1440, height: 1100 }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
      const p = await context.newPage(), errors = [], mutations = [];
      p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text()); });
      p.on('request', (r) => { if (r.method() !== 'GET') mutations.push(r.url()); });
      await observePreview(p); await observeLabController(p);
      await p.goto(`${base}/#/lab/${id}`); await p.locator('.sim-workbench').waitFor();
      await enter(p);
      if (plan.wrong.type === 'use_tool') { await drag(p, plan, plan.wrong, touch, true); assert.equal((await state(p)).last_seq, 0); }
      const wrong = await perform(p, plan, plan.wrong, touch); assert.equal(wrong.feedback_code, plan.code); assert.equal(wrong.accepted, plan.acceptedWrong ?? false);
      assert.ok((await p.locator('.practice-feedback').textContent()).length > 5);
      const reference = createLocalTransport(id); assert.deepEqual(wrong, await reference.dispatch(plan.wrong));
      for (let i = 0; i < plan.happy.length; i++) {
        const actual = await perform(p, plan, plan.happy[i], touch); assert.deepEqual(actual, await reference.dispatch(plan.happy[i]));
        if (i === 1) {
          await p.locator('[data-mode="2d"]').click(); assert.deepEqual(await state(p), actual);
          await p.locator('[data-mode="3d"]').click(); await p.locator('.lab-preview-canvas canvas').waitFor(); assert.deepEqual(await state(p), actual); await enter(p);
        }
      }
      const completed = await state(p); assert.equal(completed.state.status, 'completed');
      assert.equal(completed.score, plan.acceptedWrong ? 100 : 95); reference.dispose();
      await p.locator('.practice-canvas canvas').scrollIntoViewIfNeeded(); await p.screenshot({ path: `test-results/p08-${id}-${touch ? 'touch' : 'mouse'}.png` });
      await p.locator('[data-mode="2d"]').click();
      await p.locator('.lab-primary > section').filter({ has: p.locator('#lab-progress') }).locator('button').first().click();
      assert.equal((await state(p)).last_seq, 0);
      for (const a of [plan.wrong, ...plan.happy]) await perform(p, plan, a, touch, '2d');
      assert.deepEqual(await state(p), completed);
      await p.locator('.lab-primary > section').filter({ has: p.locator('#lab-progress') }).locator('button').first().click(); await enter(p);
      for (const a of plan.happy) await perform(p, plan, a, touch);
      assert.equal((await state(p)).score, 100);
      if (touch) { await p.setViewportSize({ width: 320, height: 900 }); await settle(p); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true); }
      await p.evaluate(() => { location.hash = '#/experiments'; }); await p.locator('#cards').waitFor();
      const cleanup = await p.evaluate(() => ({ listeners: window.__previewListeners.length, records: window.__previewRecords.map((r) => ({ frames: r.frames.size, geometry: [r.geometryCount, r.geometryDisposals], material: [r.materialCount, r.materialDisposals], memory: r.renderer.info.memory.geometries })) }));
      assert.equal(cleanup.listeners, 0); for (const r of cleanup.records) { assert.equal(r.frames, 0); assert.equal(r.geometry[0], r.geometry[1]); assert.equal(r.material[0], r.material[1]); assert.equal(r.memory, 0); }
      assert.deepEqual(errors, []); assert.deepEqual(mutations, []);
      results.push({ id, touch, score: completed.score, actions: completed.last_seq, errors, cleanup });
      await writeFile('test-results/p08-practice-results.json', JSON.stringify(results, null, 2));
      console.log(`PASS ${id} ${touch ? 'touch390/320' : 'mouse1440'} wrong+happy/parity/reset/happy100/modes/offline/console/cleanup`);
      await context.close();
    }
  }
} finally { await browser.close(); }
