// Test-only viewer. No public route, no production UI integration, no action API.
export async function installWorkbenchHarness(page) {
  // Serve test CSS as a same-origin resource so the harness obeys production CSP.
  const css = `
      #onion-workbench-harness { margin:16px auto;max-width:1140px;padding:20px;background:#fff;color:#183b3c;border:1px solid #c4d7cf;border-radius:16px;font-family:system-ui,sans-serif; }
      #onion-workbench-harness h1 {font-size:clamp(20px,3vw,30px);margin:6px 0 8px}
      #onion-workbench-harness p {margin:6px 0 14px;line-height:1.5}
      #onion-workbench-toolbar {display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
      #onion-workbench-toolbar button {font-size:13px;padding:9px 12px;border:1px solid #87a9a0;border-radius:8px;background:#f5faf7;color:#183b3c;cursor:pointer}
      #onion-workbench-container {width:100%;aspect-ratio:1.8;overflow:hidden;border-radius:10px;background:#f1f5f9}
      #onion-workbench-legend {display:flex;flex-wrap:wrap;gap:8px 18px;margin:14px 0;padding:0;list-style:none;font-size:13px}
      #onion-workbench-status {font-size:12px;color:#46665e}
      @media(max-width:600px){#onion-workbench-harness{margin:8px;padding:12px}#onion-workbench-container{aspect-ratio:1}}
    `;
  await page.route('**/__test-workbench.css', (route) => route.fulfill({ status: 200, contentType: 'text/css', body: css }));
  await page.evaluate(async () => {
    const { THREE, OrbitControls } = await import('/vendor/three.js');
    const { createSceneEngine } = await import('/js/simulation3d/core/scene-engine.js');
    const { createOnionWorkbench } = await import('/js/simulation3d/experiments/onion-workbench.js');
    const style = document.createElement('link'); style.rel = 'stylesheet'; style.href = '/__test-workbench.css';
    await new Promise((resolve, reject) => { style.onload = resolve; style.onerror = reject; document.head.append(style); });
    const section = document.createElement('section'); section.id = 'onion-workbench-harness';
    const eyebrow = document.createElement('p'); eyebrow.textContent = 'BIOLAB / GÓC THỰC HÀNH'; eyebrow.style.cssText = 'font-size:11px;letter-spacing:2px;color:#4c7a70;font-weight:700';
    const title = document.createElement('h1'); title.textContent = 'Quan sát biểu bì hành';
    const description = document.createElement('p'); description.textContent = 'Xem trước 3D · Dụng cụ minh họa, chưa thao tác thí nghiệm. Kéo để xoay, cuộn hoặc chụm hai ngón để zoom.';
    description.style.fontSize = '13px';
    const toolbar = document.createElement('div'); toolbar.id = 'onion-workbench-toolbar';
    const container = document.createElement('div'); container.id = 'onion-workbench-container';
    const legend = document.createElement('ul'); legend.id = 'onion-workbench-legend'; legend.setAttribute('aria-label', 'Dụng cụ trên bàn');
    const status = document.createElement('p'); status.id = 'onion-workbench-status';
    section.append(eyebrow, title, description, toolbar, container, legend, status);
    document.body.prepend(section);
    const records = []; let current;
    function mountMain() {
      current?.engine.dispose();
      const record = { frames: new Set(), renders: 0, geometryDisposals: 0, materialDisposals: 0, errors: [] };
      const platform = {
        requestFrame(fn) { const id = requestAnimationFrame((t) => { record.frames.delete(id); fn(t); }); record.frames.add(id); return id; },
        cancelFrame(id) { cancelAnimationFrame(id); record.frames.delete(id); },
        createRenderer(canvas) {
          const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); record.renderer = renderer;
          const render = renderer.render.bind(renderer);
          renderer.render = (...args) => { render(...args); record.renders++; };
          return renderer;
        },
        createControls(camera) { record.controls = new OrbitControls(camera); return record.controls; },
      };
      record.engine = createSceneEngine(container, { onError(e) { record.errors.push(e.code); status.textContent = e.message; } }, platform);
      const content = createOnionWorkbench(); Object.assign(record, content);
      record.renderedAssets = new Set();
      for (const [id, { object }] of content.registry) object.traverse((o) => {
        if (o.isMesh) o.onAfterRender = () => record.renderedAssets.add(id);
      });
      const geometries = new Set(), materials = new Set();
      content.root.traverse((o) => { if (o.geometry) geometries.add(o.geometry); if (o.material) materials.add(o.material); });
      record.geometryCount = geometries.size; record.materialCount = materials.size;
      geometries.forEach((g) => g.addEventListener('dispose', () => record.geometryDisposals++));
      materials.forEach((m) => m.addEventListener('dispose', () => record.materialDisposals++));
      record.engine.mountContent(content.root); records.push(record); current = record;
      legend.replaceChildren(...[...content.registry.values()].map(({ label }) => { const li = document.createElement('li'); li.textContent = `• ${label}`; return li; }));
      status.textContent = 'Mô hình procedural tự tạo · Tỷ lệ minh họa · Không phải số liệu thực nghiệm';
    }
    function focusTools() {
      current.controls.target.set(0.65, 0.15, -0.15); current.engine.camera.position.set(2.8, 3.4, 3.8); current.controls.update();
    }
    function focusMicroscope() {
      current.controls.target.set(-2, 1.3, -0.5); current.engine.camera.position.set(0.3, 3.2, 3); current.controls.update();
    }
    for (const [label, action] of [
      ['Đặt lại góc nhìn', () => current.engine.resetCamera()], ['Cận cảnh dụng cụ', focusTools], ['Cận cảnh kính', focusMicroscope],
      ['Gỡ cảnh', () => current.engine.dispose()], ['Dựng lại cảnh', mountMain],
    ]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label; button.addEventListener('click', action); toolbar.append(button);
    }
    window.__workbench = { records, container, section, mountMain, focusTools, focusMicroscope, THREE, get current() { return current; } };
    mountMain(); scrollTo(0, 0);
  });
}
