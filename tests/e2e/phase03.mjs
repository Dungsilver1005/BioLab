import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }) });
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce' });
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5020';
const student = process.env.BIOLAB_E2E_STUDENT || JSON.parse(await readFile('.cache/p03-browser-accounts.json', 'utf8')).student;
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
let attemptRequests = 0;
page.on('request', (request) => { if (new URL(request.url()).pathname.startsWith('/api/attempts')) attemptRequests++; });
const ready = () => page.waitForFunction(() => document.querySelector('#app')?.getAttribute('aria-busy') === 'false');
const labReady = () => page.waitForFunction(() => document.querySelector('.sim-workbench')?.getAttribute('aria-busy') === 'false');
const id = () => new URL(page.url()).hash.split('/attempt/')[1];
const snapshot = (attemptId) => page.evaluate(async (attemptId) => (await fetch('/api/attempts/' + attemptId)).json(), attemptId);
async function click(selector) { await page.locator(selector).click(); await labReady(); }
async function tool(name, target) { await page.locator(`[data-tool="${name}"]`).click(); await click(`[data-target="${target}"]`); }
async function login(name) {
  await page.goto(base + '/#/login'); await ready();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(name);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('fixture-browser-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.waitForURL('**/#/student'); await ready();
}
async function newLab(slug) {
  await page.goto(base + '/#/lab/' + slug);
  await page.waitForURL(/\/attempt\/[0-9a-f]{24}$/); await labReady();
  return id();
}
try {
  await mkdir('test-results', { recursive: true });
  for (const slug of ['onion-epidermis', 'photosynthesis-light', 'seed-germination']) {
    await page.goto(base + '/#/lab/' + slug); await labReady();
    assert.ok(!page.url().includes('/attempt/'));
    await page.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click(); await labReady();
  }
  assert.equal(attemptRequests, 0);
  console.log('PASS guest uses all three local labs/reset without any attempt API request');
  await login(student);
  const onion = await newLab('onion-epidermis');
  await tool('dropper', 'slide');
  assert.equal((await snapshot(onion)).rejected_count, 1);
  const sent = [];
  let loseResponse = true;
  await page.route(`**/api/attempts/${onion}/actions`, async (route) => {
    sent.push(route.request().postDataJSON());
    const response = await route.fetch();
    if (loseResponse) { loseResponse = false; await route.abort('failed'); }
    else await route.fulfill({ response });
  });
  await page.locator('[data-tool="forceps"]').click();
  await page.locator('[data-target="onion"]').click();
  await page.locator('.retry-action:not([hidden])').waitFor();
  assert.ok(await page.locator('.sim-workbench').evaluate((element) => element.inert));
  assert.equal((await snapshot(onion)).last_seq, 2);
  await page.locator('.retry-action').click(); await labReady();
  assert.deepEqual(sent[0], sent[1]);
  assert.equal((await snapshot(onion)).last_seq, 2);
  await page.unroute(`**/api/attempts/${onion}/actions`);
  const before = await snapshot(onion);
  await page.reload(); await labReady();
  assert.equal(id(), onion); assert.deepEqual(await snapshot(onion), before);
  await page.goto(base + '/#/student'); await ready();
  await page.locator(`a[href="#/lab/onion-epidermis/attempt/${onion}"]`).click(); await labReady();
  for (const [name, target] of [['onion_sample', 'slide'], ['dropper', 'slide'], ['coverslip', 'slide'], ['prepared_slide', 'microscope']]) await tool(name, target);
  await click('[data-focus="coarse"]'); await click('[data-observe]');
  assert.equal((await snapshot(onion)).score, 95);
  assert.ok(await page.locator('[data-observe]').isDisabled());
  await page.reload(); await labReady(); assert.equal((await snapshot(onion)).score, 95);
  await page.screenshot({ path: 'test-results/phase03-onion-completed.png', fullPage: true });
  await page.getByRole('button', { name: 'Tạo lượt thực hành mới', exact: true }).click();
  await page.waitForFunction((old) => location.hash.includes('/attempt/') && !location.hash.endsWith(old), onion); await labReady();
  const conflictId = id();
  await page.evaluate(async (attemptId) => {
    const session = await (await fetch('/api/session')).json();
    await fetch(`/api/attempts/${attemptId}/actions`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session.csrf_token },
      body: JSON.stringify({ seq: 1, action: { type: 'use_tool', params: { tool: 'dropper', target: 'slide' } } }) });
  }, conflictId);
  await tool('forceps', 'onion');
  assert.match(await page.locator('.lab-primary').innerText(), /Đã đồng bộ trạng thái/);
  assert.equal((await snapshot(conflictId)).last_seq, 1);
  await tool('forceps', 'onion');
  assert.equal((await snapshot(conflictId)).last_seq, 2);
  console.log('PASS onion score95, lost committed response/exact retry, reload/resume/read-only/new attempt, 409 sync requiring an explicit new action');

  const photo = await newLab('photosynthesis-light');
  await click('[data-finish]');
  for (const level of [0, 50, 100]) {
    if (await page.locator('[data-setting="light"]').inputValue() !== String(level)) {
      await page.locator('[data-setting="light"]').selectOption(String(level)); await labReady();
    }
    await click('[data-run]');
  }
  await click('[data-finish]'); assert.equal((await snapshot(photo)).score, 95);
  await page.reload(); await labReady(); assert.equal(await page.locator('tbody tr').count(), 3);
  assert.ok(await page.locator('[data-run]').isDisabled());
  await page.screenshot({ path: 'test-results/phase03-photosynthesis-completed.png', fullPage: true });
  const germ = await newLab('seed-germination');
  await click('[data-advance]'); await click('[data-start]');
  for (let day = 0; day < 5; day++) await click('[data-advance]');
  await click('[data-finish]'); assert.equal((await snapshot(germ)).score, 95);
  await page.reload(); await labReady(); assert.equal(await page.locator('tbody tr').count(), 6);
  await page.screenshot({ path: 'test-results/phase03-germination-completed.png', fullPage: true });
  console.log('PASS photosynthesis and germination server score95, recorded trials/history and completion persist after reload');

  let creationCount = 0;
  await page.route('**/api/attempts', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    creationCount++;
    await route.fetch(); await route.abort('failed');
  });
  await page.goto(base + '/#/lab/seed-germination');
  await page.getByRole('heading', { name: 'Chưa xác nhận lượt thực hành mới' }).waitFor();
  assert.equal(creationCount, 1); assert.equal(await page.locator('#retry').count(), 0);
  await page.unroute('**/api/attempts');
  await page.evaluate(async () => {
    const session = await (await fetch('/api/session')).json();
    for (let index = 0; index < 8; index++) await fetch('/api/attempts', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session.csrf_token },
      body: JSON.stringify({ experiment_id: 'seed-germination' }) });
  });
  await page.goto(base + '/#/student'); await ready();
  assert.equal(await page.locator('[data-history] tbody tr').count(), 10);
  await page.locator('[data-history-next]').click();
  await page.locator('[data-history-message]').filter({ hasText: 'Trang 2' }).waitFor();
  await page.locator('[data-history-prev]').click();
  await page.locator('[data-history-message]').filter({ hasText: 'Trang 1' }).waitFor();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.screenshot({ path: 'test-results/phase03-history-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.waitForURL('**/#/login'); await ready();
  const other = 'e2e_other_' + Date.now().toString(36);
  await page.goto(base + '/#/register'); await ready();
  await page.getByLabel('Tên đăng nhập', { exact: true }).fill(other);
  await page.getByLabel('Tên hiển thị', { exact: true }).fill('Người thử khác');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('fixture-browser-password');
  await page.getByRole('button', { name: 'Tạo tài khoản học sinh' }).click();
  await page.waitForURL('**/#/student'); await ready();
  assert.equal(await page.locator('[data-history] tbody tr').count(), 0);
  assert.equal(await page.locator(`a[href*="${onion}"]`).count(), 0);
  const forbidden = await page.evaluate(async (oldId) => (await fetch('/api/attempts/' + oldId)).status, onion);
  assert.equal(forbidden, 404);
  assert.deepEqual(errors, []);
  console.log('PASS uncertain creation is not retried, history pagination/mobile, account switching clears history and denies the previous owner attempt');
} finally { await browser.close(); }
