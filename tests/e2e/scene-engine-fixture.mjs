// Test-only primitive fixture: injected into a same-origin offline page.
// No public demo route/assets and no experiment action/attempt integration.
export async function installSceneHarness(page) {
  await page.evaluate(async () => {
    const { THREE, OrbitControls } = await import('/vendor/three.js');
    const { createSceneEngine } = await import('/js/simulation3d/core/scene-engine.js');
    const section = document.createElement('section');
    section.id = 'scene-engine-harness';
    section.style.cssText = 'margin:16px auto;max-width:1120px;padding:12px;background:white;color:#172554;border:1px solid #94a3b8;border-radius:12px';
    const title = document.createElement('h1');
    title.textContent = 'Kiểm thử Scene Engine — cảnh mô phỏng';
    title.style.fontSize = '22px';
    const description = document.createElement('p');
    description.textContent = 'Kéo để xoay • Cuộn hoặc chụm hai ngón để zoom. Hình học minh họa, không phải số liệu thực nghiệm.';
    const toolbar = document.createElement('div');
    toolbar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px';
    const container = document.createElement('div');
    container.id = 'scene-engine-container';
    container.style.cssText = 'width:100%;height:480px;overflow:hidden;border-radius:8px';
    const status = document.createElement('p');
    status.id = 'scene-engine-status';
    section.append(title, description, toolbar, container, status);
    document.body.prepend(section);
    const records = [];
    let engine;
    function root() {
      const group = new THREE.Group();
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.9 }));
      plane.rotation.x = -Math.PI / 2;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }));
      // Self-created white texel also exercises actual GPU texture lifecycle.
      const texture = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      texture.needsUpdate = true;
      box.material.map = texture;
      box.position.set(-1.6, 0.75, 0);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 20), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
      sphere.position.set(1.1, 0.9, 0.5);
      const small = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      small.position.set(0.2, 0.4, -1.7);
      group.add(plane, box, sphere, small);
      return group;
    }
    function mount(target = container, options = {}, overrides = {}) {
      const record = { frames: new Set(), renders: 0, rendererDisposals: 0, controlsDisposals: 0, disconnects: 0, geometryDisposals: 0, materialDisposals: 0, textureDisposals: 0, errors: [] };
      records.push(record);
      const platform = {
        requestFrame(fn) {
          const id = requestAnimationFrame((time) => { record.frames.delete(id); fn(time); });
          record.frames.add(id); return id;
        },
        cancelFrame(id) { cancelAnimationFrame(id); record.frames.delete(id); },
        createRenderer(canvas) {
          const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
          record.renderer = renderer;
          const render = renderer.render.bind(renderer), dispose = renderer.dispose.bind(renderer);
          renderer.render = (...args) => { record.renders++; return render(...args); };
          renderer.dispose = () => { record.rendererDisposals++; dispose(); };
          return renderer;
        },
        createControls(camera) {
          const controls = new OrbitControls(camera);
          record.controls = controls;
          const dispose = controls.dispose.bind(controls);
          controls.dispose = () => { record.controlsDisposals++; dispose(); };
          return controls;
        },
        ResizeObserver: class {
          constructor(fn) { this.observer = new ResizeObserver(fn); }
          observe(target) { this.observer.observe(target); }
          disconnect() { record.disconnects++; this.observer.disconnect(); }
        },
        ...overrides,
      };
      record.engine = createSceneEngine(target, { onError(error) { record.errors.push(error.code); status.textContent = error.message; }, ...options }, platform);
      const content = root();
      content.traverse((object) => {
        object.geometry?.addEventListener('dispose', () => record.geometryDisposals++);
        object.material?.addEventListener('dispose', () => record.materialDisposals++);
        object.material?.map?.addEventListener('dispose', () => record.textureDisposals++);
      });
      record.engine.mountContent(content);
      return record;
    }
    function mountMain() {
      engine?.dispose();
      engine = mount().engine;
      status.textContent = 'WebGL đang hoạt động. Trục Y hướng lên.';
    }
    for (const [label, action] of [
      ['Đặt lại góc nhìn', () => engine?.resetCamera()],
      ['Gỡ cảnh', () => { engine?.dispose(); status.textContent = 'Đã gỡ cảnh và giải phóng tài nguyên.'; }],
      ['Dựng lại cảnh', mountMain],
    ]) {
      const button = document.createElement('button'); button.textContent = label; button.type = 'button';
      button.addEventListener('click', action); toolbar.append(button);
    }
    window.__sceneHarness = { mount, mountMain, records, container, section, get engine() { return engine; }, createSceneEngine, THREE };
    mountMain();
    scrollTo(0, 0);
  });
}
