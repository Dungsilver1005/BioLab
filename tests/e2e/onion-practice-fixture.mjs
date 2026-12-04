import assert from 'node:assert/strict';
import { createLocalTransport } from '../../public/js/simulation/local-transport.js';

// Explicit in-memory protocol mock. It is never evidence of Atlas persistence.
export async function installPracticeStudentMock(page, experimentId = 'onion-epidermis') {
  const attempts = new Map(), writes = [];
  let signedIn = true, next = 0, loseNext = false, hold = false, released = false, release;
  const user = { id: 'abcdef0123456789abcdef01', username: 'practice_fixture', display_name: 'Dữ liệu giả', role: 'student' };
  async function dto(a) {
    const snapshot = await a.transport.getSnapshot();
    return { ...snapshot, id: a.id, experiment_id: experimentId, experiment_version: 1, status: snapshot.state.status,
      assignment_id: null, started_at: '2026-12-04T01:00:00.000Z', completed_at: snapshot.state.status === 'completed' ? '2026-12-04T01:05:00.000Z' : null };
  }
  await page.route('**/api/**', async (route) => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname;
    const send = (json, status = 200) => route.fulfill({ status, json });
    if (path === '/api/session') return send({ user: signedIn ? user : null, csrf_token: 'practice-fixture-csrf' });
    if (path === '/api/auth/logout') { signedIn = false; return send({ user: null, csrf_token: 'practice-logout-csrf' }); }
    if (!path.startsWith('/api/attempts')) return route.continue();
    if (req.method() === 'POST') assert.equal(req.headers()['x-csrf-token'], 'practice-fixture-csrf');
    if (path === '/api/attempts' && req.method() === 'POST') {
      const id = (++next).toString(16).padStart(24, '0'), a = { id, transport: createLocalTransport(experimentId), logs: new Map() };
      attempts.set(id, a); return send(await dto(a), 201);
    }
    if (path === '/api/attempts') {
      const rows = await Promise.all([...attempts.values()].reverse().map(dto));
      return send({ attempts: rows, limit: Number(url.searchParams.get('limit') ?? 20), offset: Number(url.searchParams.get('offset') ?? 0) });
    }
    const [, , , id, operation] = path.split('/'), a = attempts.get(id);
    if (!a) return send({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy lượt.' } }, 404);
    if (operation !== 'actions') return send(await dto(a));
    const body = req.postDataJSON(); assert.deepEqual(Object.keys(body).sort(), ['action', 'seq']); writes.push({ id, ...body });
    let response = a.logs.get(body.seq)?.response;
    if (response) assert.deepEqual(a.logs.get(body.seq).action, body.action);
    else {
      assert.equal(body.seq, (await a.transport.getSnapshot()).last_seq + 1);
      response = await a.transport.dispatch(body.action); a.logs.set(body.seq, { action: body.action, response });
    }
    if (hold) { hold = false; if (!released) await new Promise((resolve) => { release = resolve; }); }
    if (loseNext) { loseNext = false; return send({ error: { code: 'STORAGE_UNAVAILABLE', message: 'Mất phản hồi mô phỏng; hãy thử lại đúng thao tác.' } }, 503); }
    return send(response);
  });
  return { attempts, writes, dto, lose() { loseNext = true; }, hold() { hold = true; released = false; release = null; }, release() { released = true; release?.(); } };
}

// Only project real model geometry to screen. No alternate UI or input/session
// controller: the production UI, adapter, picker, reducer and controls stay real.
export async function practiceDragPath(page, index, { wrong = false } = {}) {
  await page.locator('.practice-canvas canvas').scrollIntoViewIfNeeded();
  return page.evaluate(async ({ index, wrong }) => {
    const { THREE } = await import('/vendor/three.js'), { createObjectPicker } = await import('/js/simulation3d/core/object-picker.js');
    const { ONION_SNAP_RULES } = await import('/js/simulation3d/experiments/onion-snap-config.js');
    const engine = window.__previewRecords.at(-1).engine, context = engine.getInteractionContext(), root = engine.scene.getObjectByName('onion-workbench');
    engine.scene.updateMatrixWorld(true); engine.camera.updateWorldMatrix(true, false);
    const entries = new Map(root.children.filter((o) => o.userData.assetId).map((o) => [o.userData.assetId, { id: o.userData.assetId, object: o, capabilities: { select: true } }]));
    const interaction = { getState: () => ({ mounted: true, disposed: false, registeredIds: [...entries.keys()] }), getInteractable: (id) => entries.get(id) };
    const ignored = new Set(engine.scene.children.filter((o) => ['selection-feedback','snap-feedback','onion-effects'].includes(o.name)));
    const picker = createObjectPicker({ ...context, scope: root, interaction, ignored });
    const rule = ONION_SNAP_RULES[index], object = entries.get(rule.sourceId).object, rect = context.domElement.getBoundingClientRect();
    const points = [new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3())];
    object.traverse((o) => { if (o.geometry) { o.geometry.computeBoundingSphere(); points.push(o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld)); } });
    let start, hit;
    for (const p of points) {
      const q = p.project(engine.camera), x = rect.left + (q.x + 1) * rect.width / 2, y = rect.top + (1 - q.y) * rect.height / 2;
      const candidate = picker.pick(x, y); if (candidate?.objectId === rule.sourceId) { start = { x, y }; hit = candidate; break; }
    }
    if (!hit) throw Error(`No real visible tool point for ${rule.sourceId}`);
    const from = object.getObjectByName(`anchor:${rule.sourceAnchorId}`).getWorldPosition(new THREE.Vector3());
    const target = entries.get(wrong ? 'onion-bulb' : rule.targetId).object;
    const to = target.getObjectByName(`anchor:${wrong ? 'sample' : rule.anchorId}`).localToWorld(new THREE.Vector3(...(wrong ? [0, 0, 0] : rule.approachOffset ?? [0, 0, 0])));
    const delta = to.sub(from); delta.y = 0;
    const q = new THREE.Vector3(hit.point.x, hit.point.y, hit.point.z).add(delta).project(engine.camera);
    return { start, end: { x: rect.left + (q.x + 1) * rect.width / 2, y: rect.top + (1 - q.y) * rect.height / 2 } };
  }, { index, wrong });
}
