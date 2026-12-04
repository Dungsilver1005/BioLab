// Observer only: production DOM/router, controls, renderer and workbench remain
// real. No injected viewer or alternate UI. The response wrapper records engine
// ownership so teardown and complete geometry can be asserted in a browser.
export async function observePreview(page) {
  await page.addInitScript(() => {
    window.__previewRecords = [];
    window.__previewListeners = [];
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      const owned = /\/vendor\/three\.js|\/js\/simulation3d\/|\/views\/lab-mode-view\.js/.test(new Error().stack);
      const rows = window.__previewListeners;
      if (owned && !rows.some((r) => r.target === this && r.type === type && r.fn === fn && r.capture === capture)) rows.push({ target: this, type, fn, capture });
      return add.call(this, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      const capture = typeof options === 'boolean' ? options : !!options?.capture;
      const rows = window.__previewListeners;
      const i = rows.findIndex((r) => r.target === this && r.type === type && r.fn === fn && r.capture === capture);
      if (i >= 0) rows.splice(i, 1);
      return remove.call(this, type, fn, options);
    };
  });
  await page.route('**/js/simulation3d/core/scene-engine.js', async (route) => {
    const response = await route.fetch();
    let source = (await response.text()).replace('export function createSceneEngine(', 'function createObservedEngine(');
    source = source.replace('try { renderer = createRenderer(canvas); }', 'try { renderer = createRenderer(canvas); window.__previewRenderer = renderer; }');
    source += `
export function createSceneEngine(container, options) {
  const record = { frames: new Set(), renders: 0, assets: new Set(), disposed: false, geometryCount: 0, materialCount: 0, textureCount: 0, geometryDisposals: 0, materialDisposals: 0, textureDisposals: 0 };
  const engine = createObservedEngine(container, options, {
    requestFrame(fn) { const id = requestAnimationFrame(() => { record.frames.delete(id); record.renders++; fn(); }); record.frames.add(id); return id; },
    cancelFrame(id) { record.frames.delete(id); cancelAnimationFrame(id); }
  });
  record.engine = engine; record.renderer = window.__previewRenderer;
  const mount = engine.mountContent, dispose = engine.dispose;
  engine.mountContent = (root) => {
    record.root = root;
    const geometries = new Set(), materials = new Set(), textures = new Set();
    root.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      for (const material of [o.material].flat().filter(Boolean)) { materials.add(material); for (const value of Object.values(material)) if(value?.isTexture) textures.add(value); }
      if (o.isMesh) o.onAfterRender = () => { let p=o; while(p && !p.userData.assetId) p=p.parent; if(p) record.assets.add(p.userData.assetId); };
    });
    record.geometryCount = geometries.size; record.materialCount = materials.size; record.textureCount = textures.size;
    geometries.forEach((g) => g.addEventListener('dispose', () => record.geometryDisposals++));
    materials.forEach((m) => m.addEventListener('dispose', () => record.materialDisposals++));
    textures.forEach((t) => t.addEventListener('dispose', () => record.textureDisposals++));
    return mount(root);
  };
  engine.dispose = () => { record.disposed = true; return dispose(); };
  window.__previewRecords.push(record);
  return engine;
}
`;
    await route.fulfill({ response, body: source });
  });
}
