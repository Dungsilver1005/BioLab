import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseRoute } from '../../public/js/router.js';
import { getJson, getExperiments, getExperiment } from '../../public/js/api.js';
import { filterExperiments, renderCards } from '../../public/js/catalog.js';
import { renderLab, simulatorRegistry } from '../../public/js/lab.js';

const records = JSON.parse(await readFile(new URL('../../data/experiments.json', import.meta.url), 'utf8')).experiments;

test('hash router resolves home/library/labs and safely rejects malformed paths', () => {
  assert.deepEqual(parseRoute(''), { name: 'home' });
  assert.deepEqual(parseRoute('#/'), { name: 'home' });
  assert.deepEqual(parseRoute('#/experiments'), { name: 'experiments' });
  assert.deepEqual(parseRoute('#/lab/onion-epidermis'), { name: 'lab', id: 'onion-epidermis' });
  for (const path of ['#/unknown', '#/lab/', '#/lab/a/b', '#/lab/%3Cscript%3E', '#/%E0%A4%A']) {
    assert.equal(parseRoute(path).name, 'not-found');
  }
});

test('search handles Vietnamese accents, đ, whitespace, grade and empty results', () => {
  assert.equal(filterExperiments(records, '  te bao  ')[0].id, 'onion-epidermis');
  assert.equal(filterExperiments(records, 'dieu kien')[0].id, 'seed-germination');
  assert.equal(filterExperiments(records, '', '7').length, 3);
  assert.equal(filterExperiments(records, 'hành', '7').length, 0);
  assert.match(renderCards([]), /Chưa tìm thấy/);
});

test('catalog escapes untrusted text in titles and URLs', () => {
  const rendered = renderCards([{ ...records[0], title: '<img onerror="x">', id: '" onclick="x' }]);
  assert.ok(!rendered.includes('<img'));
  assert.ok(!rendered.includes('href="#/lab/" onclick='));
  assert.ok(rendered.includes('&lt;img'));
});

test('lab exposes guidance and pending status without fabricated completion', () => {
  assert.ok(simulatorRegistry.has('onion-epidermis@1'));
  assert.ok(simulatorRegistry.has('photosynthesis-light@1'));
  assert.ok(simulatorRegistry.has('seed-germination@1'));
  for (const record of records) {
    const markup = renderLab(record);
    assert.match(markup, /Phòng thực hành đang phát triển/);
    assert.match(markup, /Chưa có lượt thực hành/);
    assert.match(markup, /value="0"/);
    assert.match(markup, /disabled/);
    assert.equal((markup.match(/<li><h3>/g) || []).length, record.steps.length);
  }
});

test('API client uses same origin, signal and encoded slug', async () => {
  const signal = new AbortController().signal;
  const fetcher = async (path, options) => {
    assert.equal(path, '/api/experiments');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.signal, signal);
    return { ok: true, json: async () => ({ experiments: records }) };
  };
  assert.equal((await getExperiments({ fetcher, signal })).length, records.length);
  await getExperiment('a/b', { fetcher: async (path) => {
    assert.equal(path, '/api/experiments/a%2Fb');
    return { ok: true, json: async () => records[0] };
  } });
});

test('API client handles network, 404, invalid JSON and abort', async () => {
  await assert.rejects(getJson('https://example.org/api/'), /Đường dẫn API/);
  await assert.rejects(getJson('/api/experiments', { fetcher: async () => { throw new Error('network'); } }), /Không thể kết nối/);
  await assert.rejects(getJson('/api/missing', { fetcher: async () => ({ ok: false, status: 404 }) }), (error) => error.status === 404);
  await assert.rejects(getJson('/api/experiments', { fetcher: async () => ({ ok: true, json: async () => { throw new Error(); } }) }), /không hợp lệ/);
  await assert.rejects(getExperiments({ fetcher: async () => ({ ok: true, json: async () => ({}) }) }), /không hợp lệ/);
  const aborted = new DOMException('Aborted', 'AbortError');
  await assert.rejects(getJson('/api/experiments', { fetcher: async () => { throw aborted; } }), (error) => error === aborted);
});
