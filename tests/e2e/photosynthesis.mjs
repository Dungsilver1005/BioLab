import assert from 'node:assert/strict';
import { openPractice } from './practice-helpers.mjs';
const { browser, page, errors, base, ready, noOverflow } = await openPractice('photosynthesis-light');
const setting = (key) => page.locator(`[data-setting="${key}"]`);
const run = () => page.locator('[data-run]').click();
const chartData = () => page.evaluate(async () => {
  const { Chart } = await import('/vendor/chart.js');
  const chart = Chart.getChart(document.querySelector('.chart-frame canvas'));
  return chart.data.datasets.map(({ label, data }) => ({ label, data }));
});
const points = async () => (await chartData()).flatMap((dataset) => dataset.data);
try {
  assert.equal((await points()).length, 0);
  await page.locator('[data-finish]').click();
  await page.locator('.sim-feedback').filter({ hasText: 'Chưa đủ' }).waitFor();
  for (const level of [0, 50, 100]) {
    const count = await page.locator('tbody tr').count();
    await setting('light').selectOption(String(level));
    assert.equal((await points()).length, count);
    await run();
  }
  assert.deepEqual(await points(), [{ x: 0, y: 0 }, { x: 50, y: 70 }, { x: 100, y: 100 }]);
  assert.equal(await page.locator('tbody tr').count(), 3);
  assert.equal(await page.locator('.photo-bubble').count(), 10);
  await noOverflow();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/photosynthesis-desktop.png', fullPage: true });
  await page.locator('[data-finish]').click();
  await page.locator('.sim-feedback').filter({ hasText: 'Hoàn thành!' }).waitFor();
  assert.match(await page.locator('.lab-primary').textContent(), /95\/100/);
  console.log('PASS empty chart, no unrecorded points, 0/70/100 table/scatter, insufficient finish, completion');
  await page.getByRole('button', { name: 'Tạo lượt thực hành mới' }).click();
  assert.equal((await points()).length, 0);
  for (const [co2, light] of [[25, 100], [100, 100]]) {
    await setting('co2').selectOption(String(co2)); await setting('light').selectOption(String(light)); await run();
  }
  assert.equal((await chartData()).length, 2);
  assert.deepEqual(await points(), [{ x: 100, y: 40 }, { x: 100, y: 100 }]);
  await setting('light').selectOption('0');
  assert.equal(await page.locator('.photo-bubble').count(), 10);
  assert.equal((await points()).length, 2);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 }); await noOverflow();
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `test-results/photosynthesis-${width}.png`, fullPage: true });
  }
  // Duplicates are permitted and consume the same budget as other trials.
  for (let i = 2; i < 10; i++) await run();
  await run();
  await page.locator('.sim-feedback').filter({ hasText: 'Đã hết 10 lần thử' }).waitFor();
  assert.equal(await page.locator('tbody tr').count(), 10);
  assert.equal((await points()).length, 10);
  assert.match(await page.locator('.sim-hint').textContent(), /tạo lượt thực hành mới/);
  await page.getByRole('link', { name: 'Về thư viện thí nghiệm', exact: true }).click();
  await page.locator('.experiment-card').first().waitFor();
  assert.equal(await page.evaluate(async () => Object.keys((await import('/vendor/chart.js')).Chart.instances).length), 0);
  await page.locator('a[href="#/lab/photosynthesis-light"]').first().click(); await ready();
  assert.equal((await points()).length, 0);
  // Native select and buttons also work from the keyboard.
  await setting('light').focus(); await page.keyboard.press('Home'); await page.keyboard.press('Enter');
  await page.locator('[data-run]').focus(); await page.keyboard.press('Enter');
  assert.equal(await page.locator('tbody tr').count(), 1);
  assert.deepEqual(errors, []);
  console.log('PASS CO2 series/limiting factor, last-trial bubbles, cap 10, reset, 390/320 resize, keyboard, chart destroy/reopen, console');
} catch (error) { console.error(error); process.exitCode = 1; } finally { await browser.close(); }
