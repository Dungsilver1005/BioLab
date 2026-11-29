// Run with an installed Playwright, or set BIOLAB_PLAYWRIGHT_MODULE to its index.mjs.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.BIOLAB_PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BIOLAB_BROWSER_PATH ? { executablePath: process.env.BIOLAB_BROWSER_PATH } : { channel: 'chrome' }),
});
const base = process.env.BIOLAB_BASE_URL || 'http://127.0.0.1:5000';
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce' });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error' && !message.text().includes('Failed to load resource')) errors.push(message.text());
});
const ready = async () => page.waitForFunction(() => {
  const app = document.querySelector('#app');
  return app?.getAttribute('aria-busy') === 'false' && app.dataset.route === location.hash;
});
const noOverflow = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');

try {
  await mkdir('test-results', { recursive: true });
  await page.goto(base);
  await ready();
  assert.equal(await page.locator('.experiment-card').count(), 3);
  await noOverflow();
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true });
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'main-content');
  assert.equal(new URL(page.url()).hash, '');

  // Navigate from the keyboard and check focus follows the loaded view.
  await page.getByRole('link', { name: 'Thư viện thí nghiệm', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/#/experiments');
  await ready();
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'H1');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'search');
  const outline = await page.locator('#search').evaluate((el) => getComputedStyle(el).outlineStyle);
  assert.notEqual(outline, 'none');
  await page.getByLabel('Tìm theo tên thí nghiệm').fill('te bao');
  assert.equal(await page.locator('.experiment-card').count(), 2);
  await page.getByLabel('Khối lớp', { exact: true }).selectOption('7');
  assert.equal(await page.locator('.experiment-card').count(), 0);
  assert.ok(await page.getByRole('heading', { name: 'Chưa tìm thấy thí nghiệm' }).isVisible());
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  assert.equal(await page.locator('.experiment-card').count(), 10);
  await page.getByLabel('Khối lớp', { exact: true }).selectOption('7');
  assert.equal(await page.locator('.experiment-card').count(), 3);
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();
  await page.screenshot({ path: 'test-results/library-desktop.png', fullPage: true });
  console.log('PASS desktop home/library, search/grade/empty/reset, keyboard/focus/skip link');

  for (const slug of ['onion-epidermis', 'photosynthesis-light', 'seed-germination']) {
    await page.locator(`.experiment-card h2 a[href="#/lab/${slug}"]`).click();
    await page.waitForURL(`**/#/lab/${slug}`);
    await ready();
    assert.ok(await page.getByRole('heading', { name: 'Bàn dụng cụ' }).isVisible());
    // Phase 2 mounts a real simulator; the shell still starts without a result.
    assert.ok(await page.locator('.sim-workbench').isVisible());
    assert.equal(await page.locator('.status-label').textContent(), 'Đang thực hành');
    assert.doesNotMatch(await page.locator('.lab-primary').textContent(), /Điểm minh họa:/);
    assert.ok(await page.getByRole('button', { name: 'Tạo lượt thực hành mới' }).isEnabled());
    await page.getByRole('link', { name: 'Về thư viện thí nghiệm', exact: true }).click();
    await ready();
  }
  console.log('PASS all three mounted labs and return to library, no fabricated result, reset enabled');

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${base}/#/experiments`);
    await ready();
    await noOverflow();
    await page.screenshot({ path: `test-results/library-${width}.png`, fullPage: true });
    await page.locator('.experiment-card h2 a').first().click();
    await ready();
    await noOverflow();
    await page.screenshot({ path: `test-results/lab-${width}.png`, fullPage: true });
    await page.getByRole('link', { name: 'Trang chủ', exact: true }).click();
    await ready();
    await noOverflow();
  }
  console.log('PASS responsive home/library/lab at 390px and 320px');

  await page.goto(`${base}/#/lab/unknown`);
  await ready();
  assert.ok(await page.getByRole('heading', { name: 'Nội dung chưa có ở đây' }).isVisible());
  await page.goto(`${base}/#/bad-route`);
  await ready();
  assert.ok(await page.getByRole('heading', { name: 'Nội dung chưa có ở đây' }).isVisible());

  await page.route('**/api/experiments', (route) => route.abort());
  await page.goto(`${base}/#/experiments`);
  await ready();
  assert.ok(await page.getByRole('button', { name: 'Thử lại' }).isVisible());
  await page.unroute('**/api/experiments');
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await ready();
  assert.equal(await page.locator('.experiment-card').count(), 10);
  console.log('PASS unknown route/ID, network error and retry');

  // A stale detail request must never overwrite a newer navigation.
  await page.route('**/api/experiments/onion-epidermis', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    try { await route.continue(); } catch { /* navigation may already abort it */ }
  });
  await page.evaluate(() => { location.hash = '/lab/onion-epidermis'; });
  await page.getByRole('status').filter({ hasText: 'Đang tải nội dung' }).waitFor();
  await page.getByRole('link', { name: 'Thư viện thí nghiệm', exact: true }).click();
  await ready();
  await page.waitForTimeout(650);
  assert.equal(await page.locator('.experiment-card').count(), 10);
  await page.unroute('**/api/experiments/onion-epidermis');
  assert.deepEqual(errors, []);
  console.log('PASS loading and navigation race; no unexpected console errors or page exceptions');
} finally {
  await browser.close();
}
