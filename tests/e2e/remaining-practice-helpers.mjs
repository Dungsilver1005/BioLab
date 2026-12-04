import { control } from './remaining-practice-plans.mjs';

export const state = (p) => p.evaluate(() => window.__labControllers.at(-1).getState().snapshot);
export const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
export async function enter(p) {
  await p.locator('[data-mode=practice]').click(); await p.locator('.practice-canvas canvas').waitFor();
  await p.waitForFunction(() => document.querySelector('.lab-practice').getAttribute('aria-busy') === 'false'); await settle(p);
}
export async function drag(p, plan, action, touch = false, wrongGeometry = false) {
  await p.locator('.practice-canvas canvas').scrollIntoViewIfNeeded();
  const path = await p.evaluate(async ({ module, action, wrongGeometry }) => {
    const { createDefinition } = await import(`/js/simulation3d/experiments/${module}-practice.js`), definition = createDefinition();
    const { THREE } = await import('/vendor/three.js'), { createObjectPicker } = await import('/js/simulation3d/core/object-picker.js');
    const record = window.__previewRecords.at(-1), engine = record.engine, context = engine.getInteractionContext(), root = record.root;
    const entries = new Map(root.children.filter((o) => o.userData.instanceId).map((o) => [o.userData.instanceId, { id: o.userData.instanceId, object: o, capabilities: { select: true } }]));
    const interaction = { getState: () => ({ mounted: true, disposed: false, registeredIds: [...entries.keys()] }), getInteractable: (id) => entries.get(id) };
    const picker = createObjectPicker({ ...context, scope: root, interaction, ignored: new Set(engine.scene.children.filter((o) => /feedback/.test(o.name))) });
    const rule = definition.rules.find((r) => {
      const mapped = r.actionFor ? r.actionFor(window.__labControllers.at(-1).getState().snapshot.state.data) : r.action;
      return mapped ? mapped.type === action.type && Object.keys(mapped.params).every((k) => mapped.params[k] === action.params[k]) : r.tool === action.params.tool && r.target === action.params.target;
    });
    if (!rule) throw Error(`Missing actual pair ${JSON.stringify(action)}`);
    engine.scene.updateMatrixWorld(true); engine.camera.updateWorldMatrix(true, false);
    const object = entries.get(rule.sourceId).object, rect = context.domElement.getBoundingClientRect(), points = [new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3())];
    object.traverse((o) => { if (o.geometry) { o.geometry.computeBoundingSphere(); points.push(o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld)); } });
    const bounds = new THREE.Box3().setFromObject(object);
    for (const x of [.1, .5, .9]) for (const y of [.1, .5, .9]) for (const z of [.1, .5, .9]) points.push(new THREE.Vector3(bounds.min.x + x * (bounds.max.x - bounds.min.x), bounds.min.y + y * (bounds.max.y - bounds.min.y), bounds.min.z + z * (bounds.max.z - bounds.min.z)));
    let start, hit;
    for (const pt of points) {
      const q = pt.project(engine.camera), x = rect.left + (q.x + 1) * rect.width / 2, y = rect.top + (1 - q.y) * rect.height / 2;
      const h = picker.pick(x, y); if (h?.objectId === rule.sourceId) { start = { x, y }; hit = h; break; }
    }
    if (!hit) throw Error(`No visible pick point for ${rule.sourceId}`);
    const from = object.getObjectByName(`anchor:${rule.sourceAnchorId}`).getWorldPosition(new THREE.Vector3());
    const to = entries.get(rule.targetId).object.getObjectByName(`anchor:${rule.anchorId}`).localToWorld(new THREE.Vector3(...rule.approachOffset ?? [0, 0, 0]));
    const delta = to.sub(from); delta.y = 0; if (wrongGeometry) { delta.x = .8; delta.z = .8; }
    const q = new THREE.Vector3(hit.point.x, hit.point.y, hit.point.z).add(delta).project(engine.camera);
    return { start, end: { x: rect.left + (q.x + 1) * rect.width / 2, y: rect.top + (1 - q.y) * rect.height / 2 } };
  }, { module: plan.module, action, wrongGeometry });
  if (touch) {
    const client = await p.context().newCDPSession(p);
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...path.start, id: 1 }] });
    for (let i = 1; i <= 12; i++) await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: path.start.x + (path.end.x - path.start.x) * i / 12, y: path.start.y + (path.end.y - path.start.y) * i / 12, id: 1 }] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await client.detach();
  } else { await p.mouse.move(path.start.x, path.start.y); await p.mouse.down(); await p.mouse.move(path.end.x, path.end.y, { steps: 12 }); await p.mouse.up(); }
  await settle(p);
}
export async function input(p, plan, a, touch, mode = '3d') {
  if ((a.type === 'use_tool' || plan.dragActions?.includes(a.type) || plan.drag?.some((r) => JSON.stringify(r) === JSON.stringify(a))) && mode === '3d') await drag(p, plan, a, touch);
  else if (a.type === 'use_tool') {
    const root = p.locator('.simulation-placeholder'); await root.locator(`[data-tool="${a.params.tool}"]`).click(); await root.locator(`[data-target="${a.params.target}"]`).click();
  } else await control(p, a, mode === '3d' ? '.practice-controls' : '.simulation-placeholder');
}
export async function perform(p, plan, a, touch, mode = '3d') {
  const previous = await state(p);
  console.log(`ACTION ${plan.module} ${mode} seq${previous.last_seq + 1} ${JSON.stringify(a)}`);
  await input(p, plan, a, touch, mode);
  try { await p.waitForFunction((n) => window.__labControllers.at(-1).getState().snapshot.last_seq === n, previous.last_seq + 1); }
  catch (error) { console.error('STATE', JSON.stringify(await state(p)), 'SNAP', await p.locator('.practice-snap').textContent()); throw error; }
  return state(p);
}
