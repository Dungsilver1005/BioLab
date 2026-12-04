import assert from 'node:assert/strict';
import { openPractice } from './practice-helpers.mjs';

const { browser, page, errors, base } = await openPractice('onion-epidermis');
try {
  // Inspect initial loads before explicitly importing the vendor for this smoke.
  const initialResources = await page.evaluate(() => performance.getEntriesByType('resource').map(({ name }) => name));
  assert.equal(initialResources.filter((url) => url.includes('/vendor/three')).length, 0);
  assert.ok(initialResources.every((url) => new URL(url).origin === new URL(base).origin));
  const requests = [];
  page.on('request', (request) => requests.push(request.url()));
  for (const path of ['/vendor/three.js', '/vendor/chart.js', '/vendor/three.js.LEGAL.txt', '/vendor/three.LICENSE']) {
    const response = await page.request.get(`${base}${path}`);
    assert.equal(response.status(), 200, path);
    if (path.endsWith('.js')) assert.match(response.headers()['content-type'], /javascript/);
  }
  for (const path of ['/.env', '/backend/app.py', '/docs/workflow/STATUS.md', '/node_modules/three/package.json', '/vendor/package.json', '/public/vendor/three.js']) {
    const response = await page.request.get(`${base}${path}`);
    assert.equal(response.status(), 404, path);
    assert.equal((await response.json()).error.code, 'NOT_FOUND', path);
  }
  const imported = await page.evaluate(async () => {
    const vendor = await import('/vendor/three.js');
    const again = await import('/vendor/three.js');
    const { THREE, OrbitControls } = vendor;
    const { Chart } = await import('/vendor/chart.js');
    return {
      scene: typeof THREE.Scene, controls: typeof OrbitControls,
      sharedCore: OrbitControls.prototype instanceof THREE.Controls,
      cachedModule: vendor === again, revision: THREE.REVISION,
      chart: typeof Chart, scatter: typeof Chart.registry.getController('scatter'),
      globalThree: typeof globalThis.THREE,
    };
  });
  assert.deepEqual(imported, {
    scene: 'function', controls: 'function', sharedCore: true, cachedModule: true,
    revision: '187', chart: 'function', scatter: 'function', globalThree: 'undefined',
  });
  assert.ok(requests.every((url) => new URL(url).origin === new URL(base).origin));
  assert.equal(requests.filter((url) => url.endsWith('/vendor/three.js')).length, 1);
  assert.deepEqual(errors, []);
  console.log('PASS same-origin ESM Scene/OrbitControls/shared core/cache, Chart scatter, no initial 3D load/global/CDN, static200/private404; no WebGL renderer created');
} catch (error) { console.error(error); process.exitCode = 1; }
finally { await browser.close(); }
