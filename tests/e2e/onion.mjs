import assert from 'node:assert/strict';
import { openPractice } from './practice-helpers.mjs';
const { browser, page, errors, base, ready, noOverflow } = await openPractice('onion-epidermis');
const pairs = [['forceps', 'onion'], ['onion_sample', 'slide'], ['dropper', 'slide'], ['coverslip', 'slide'], ['prepared_slide', 'microscope']];
const feedback = page.locator('.sim-feedback');
async function choose(tool, target, keyboard = false) {
  for (const locator of [page.locator(`[data-tool="${tool}"]`), page.locator(`[data-target="${target}"]`)]) {
    if (keyboard) { await locator.focus(); await page.keyboard.press('Enter'); } else await locator.click();
  }
}
try {
  await page.locator('[data-tool="dropper"]').dragTo(page.locator('[data-target="slide"]'));
  await feedback.filter({ hasText: 'chưa đúng bước' }).waitFor();
  assert.equal(await page.locator('#lab-progress').getAttribute('value'), '0');
  for (const [tool, target] of pairs) await page.locator(`[data-tool="${tool}"]`).dragTo(page.locator(`[data-target="${target}"]`));
  assert.equal(await page.locator('#lab-progress').getAttribute('value'), '5');
  await page.locator('[data-objective="10"]').click();
  await feedback.filter({ hasText: 'lấy nét ở vật kính hiện tại' }).waitFor();
  await page.locator('[data-focus="coarse"]').click();
  await page.locator('[data-objective="40"]').click();
  await feedback.filter({ hasText: 'Tăng lần lượt' }).waitFor();
  await page.locator('[data-objective="10"]').click();
  await page.locator('[data-focus="fine"]').click();
  await page.locator('[data-objective="40"]').click();
  await page.locator('[data-focus="coarse"]').click();
  await feedback.filter({ hasText: 'hãy dùng chỉnh tinh' }).waitFor();
  await page.locator('[data-focus="fine"]').click();
  await page.locator('[data-observe]').click();
  await feedback.filter({ hasText: 'Hoàn thành!' }).waitFor();
  assert.match(await page.locator('.scope-caption').textContent(), /400×/);
  assert.match(await page.locator('.lab-primary').textContent(), /80\/100/);
  await noOverflow();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: 'test-results/onion-desktop.png', fullPage: true });
  console.log('PASS native drag/drop: wrong pair, full path, focus/zoom ordering, complete, illustrative score');
  for (const width of [390, 320]) {
    console.log(`START keyboard/mobile ${width}`);
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole('button', { name: 'Tạo lượt thực hành mới' }).click();
    assert.equal(await page.locator('#lab-progress').getAttribute('value'), '0');
    for (const [tool, target] of pairs) await choose(tool, target, true);
    await page.getByRole('button', { name: 'Chỉnh thô', exact: true }).focus(); await page.keyboard.press('Enter');
    await page.locator('[data-observe]').focus(); await page.keyboard.press('Enter');
    await feedback.filter({ hasText: 'Hoàn thành!' }).waitFor();
    assert.match(await page.locator('.lab-primary').textContent(), /100\/100/);
    await noOverflow();
    console.log(`PASS keyboard completion/reset/no overflow ${width}`);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `test-results/onion-${width}.png`, fullPage: true });
  }
  await page.goto(`${base}/#/experiments`);
  await page.locator('.experiment-card').first().waitFor();
  await page.locator('a[href="#/lab/onion-epidermis"]').first().click(); await ready();
  await choose('forceps', 'onion');
  assert.equal(await page.locator('#lab-progress').getAttribute('value'), '1');
  assert.deepEqual(errors, []);
  console.log('PASS reset, keyboard completion at 390/320, reduced motion, route cleanup/reopen, console');
} catch (error) { console.error(error); process.exitCode = 1; } finally { await browser.close(); }
