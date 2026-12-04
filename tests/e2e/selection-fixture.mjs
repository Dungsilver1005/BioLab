import { readFile } from 'node:fs/promises';

export async function installSelectionHarness(page, { drag = false, snap = false } = {}) {
  if (snap) drag = true;
  await Promise.all(['interaction-engine', 'object-picker', 'selection-controller', 'selection-feedback', ...(drag ? ['drag-controller', 'drag-motion'] : [])].map(async (name) => {
    const source = await readFile(new URL(`../../public/js/simulation3d/core/${name}.js`, import.meta.url), 'utf8');
    await page.route(`**/js/simulation3d/core/${name}.js`, (route) => route.fulfill({ contentType: 'text/javascript', body: source }));
  }));
  if (snap) for (const path of ['core/snap-resolver', 'core/snap-controller', 'experiments/onion-snap-config']) {
    const source = await readFile(new URL(`../../public/js/simulation3d/${path}.js`, import.meta.url), 'utf8');
    await page.route(`**/js/simulation3d/${path}.js`, (route) => route.fulfill({ contentType: 'text/javascript', body: source }));
  }
  await page.evaluate(async ({ enableDrag, enableSnap }) => {
    const { THREE, OrbitControls } = await import('/vendor/three.js');
    const { createSceneEngine } = await import('/js/simulation3d/core/scene-engine.js');
    const { createOnionWorkbench, WORKBENCH_LAYOUT } = await import('/js/simulation3d/experiments/onion-workbench.js');
    const { createSelectionController } = await import('/js/simulation3d/core/selection-controller.js');
    const { createDragController } = enableDrag ? await import('/js/simulation3d/core/drag-controller.js') : {};
    const section = document.createElement('section'); section.id = 'selection-harness';
    section.style.cssText = 'width:90%;margin:24px auto;padding:16px;background:white;border:1px solid #94a3b8';
    const title = document.createElement('h2'); title.textContent = 'Kiểm thử lựa chọn dụng cụ 3D';
    const status = document.createElement('p'); status.id = 'selection-status'; status.setAttribute('role', 'status');
    const container = document.createElement('div'); container.style.cssText = 'width:100%;height:420px';
    section.append(title, status, container); document.body.prepend(section);
    const content = createOnionWorkbench(), disabled = new Set(), events = [], feedback = [], listeners = [], candidates = [];
    const snapIntents = [], occupied = new Set(); let snapController, snapFactory;
    const movable = new Set(['glass-slide', 'cover-slip', 'tweezers', 'dropper', 'onion-sample']);
    const frames = new Set(), modelGeometry = new Set(), modelMaterial = new Set(), helpers = new Set();
    const counts = { renders: 0, rendererDisposals: 0, controlsDisposals: 0, modelGeometryDisposals: 0,
      modelMaterialDisposals: 0, helperGeometryDisposals: 0, helperMaterialDisposals: 0 };
    const materials = [];
    content.root.traverse((object) => {
      if (object.geometry) modelGeometry.add(object.geometry);
      for (const material of [object.material].flat().filter(Boolean)) modelMaterial.add(material);
      if (object.material) materials.push([object, object.material]);
    });
    const colors = [...modelMaterial].map((m) => [m, m.color?.getHex(), m.opacity]);
    modelGeometry.forEach((g) => g.addEventListener('dispose', () => counts.modelGeometryDisposals++));
    modelMaterial.forEach((m) => m.addEventListener('dispose', () => counts.modelMaterialDisposals++));
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    function trackAdd(target, type, fn) {
      if (/\/core\/(interaction-engine|selection-controller)\.js/.test(new Error().stack)
          && !listeners.some((r) => r.target === target && r.type === type && r.fn === fn)) listeners.push({ target, type, fn });
    }
    function trackRemove(target, type, fn) {
      const index = listeners.findIndex((r) => r.target === target && r.type === type && r.fn === fn);
      if (index >= 0) listeners.splice(index, 1);
    }
    EventTarget.prototype.addEventListener = function (type, fn, options) { trackAdd(this, type, fn); return add.call(this, type, fn, options); };
    EventTarget.prototype.removeEventListener = function (type, fn, options) { trackRemove(this, type, fn); return remove.call(this, type, fn, options); };
    let canvas, controls, renderer;
    const engine = createSceneEngine(container, {}, {
      requestFrame(fn) { const id = requestAnimationFrame((time) => { frames.delete(id); fn(time); }); frames.add(id); return id; },
      cancelFrame(id) { cancelAnimationFrame(id); frames.delete(id); },
      createRenderer(element) {
        canvas = element; canvas.tabIndex = 0;
        renderer = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl2'), antialias: true });
        const render = renderer.render.bind(renderer), dispose = renderer.dispose.bind(renderer);
        renderer.render = (...args) => { counts.renders++; snapController?.refresh(); return render(...args); };
        renderer.dispose = () => { counts.rendererDisposals++; dispose(); }; return renderer;
      },
      createControls(camera) {
        controls = new OrbitControls(camera);
        const dispose = controls.dispose.bind(controls), ca = controls.addEventListener, cr = controls.removeEventListener;
        controls.dispose = () => { counts.controlsDisposals++; dispose(); };
        controls.addEventListener = function (type, fn) { trackAdd(this, type, fn); return ca.call(this, type, fn); };
        controls.removeEventListener = function (type, fn) { trackRemove(this, type, fn); return cr.call(this, type, fn); };
        return controls;
      },
    });
    engine.mountContent(content.root);
    engine.scene.addEventListener('childadded', ({ child }) => {
      if (!['selection-feedback', 'snap-feedback'].includes(child.name)) return;
      child.traverse((object) => {
        if (!object.geometry) return;
        helpers.add(object);
        object.geometry.addEventListener('dispose', () => counts.helperGeometryDisposals++);
        object.material.addEventListener('dispose', () => counts.helperMaterialDisposals++);
      });
    });
    if (enableSnap) {
      const { createSnapResolver } = await import('/js/simulation3d/core/snap-resolver.js');
      const { createSnapController, createSnapDragController } = await import('/js/simulation3d/core/snap-controller.js');
      const { ONION_SNAP_RULES } = await import('/js/simulation3d/experiments/onion-snap-config.js');
      const snapStatus = document.createElement('p'); snapStatus.id = 'snap-status'; snapStatus.setAttribute('role', 'status');
      // Feedback must not move the canvas while a captured pointer is dragging.
      status.style.minHeight = '3em'; snapStatus.style.minHeight = '4.5em';
      snapStatus.textContent = 'Đưa dụng cụ gần đúng đích. Cảnh mô phỏng kiểm thử.';
      section.insertBefore(snapStatus, container);
      const resolver = createSnapResolver({ scope: content.root, ownerId: 'onion-epidermis', rules: ONION_SNAP_RULES,
        getObject: (id) => content.registry.get(id)?.object, isEnabled: (id) => !disabled.has(id),
        isOccupied: (id, slot) => occupied.has(`${id}:${slot}`) });
      snapController = createSnapController({ resolver, scene: engine.scene, onIntent: (intent) => snapIntents.push(intent),
        onFeedback(event) { snapStatus.textContent = event.provisional ? 'Đã gắn tạm. Chưa xác nhận bước thực hành.'
          : event.targetId ? `Có thể gắn vào: ${content.registry.get(event.targetId).label}. Chỉ kiểm tra hình học.`
            : 'Đưa dụng cụ gần đúng đích. Cảnh mô phỏng kiểm thử.'; } });
      snapFactory = (options) => createSnapDragController({ ...options, snap: snapController });
      canvas.addEventListener('webglcontextlost', snapController.dispose);
    }
    const selection = createSelectionController({ scene: engine.scene, camera: engine.camera, domElement: canvas, controls,
      scope: content.root, isEnabled: (record) => !disabled.has(record.id), onIntent(event) {
        events.push(event);
        if (enableDrag && event.type === 'drag') status.textContent = `Đang kéo: ${content.registry.get(event.objectId).label}`;
      },
      drag: enableDrag ? { createController: snapFactory ?? createDragController, policyFor: () => ({ id: 'onion-bench-horizontal-v1',
        frame: content.root, min: [-WORKBENCH_LAYOUT.width / 2, -WORKBENCH_LAYOUT.depth / 2],
        max: [WORKBENCH_LAYOUT.width / 2, WORKBENCH_LAYOUT.depth / 2], surfaceY: WORKBENCH_LAYOUT.surfaceY }),
      onDropCandidate(candidate) {
        candidates.push(candidate);
        status.textContent = enableSnap ? `Đã thả: ${content.registry.get(candidate.objectId).label}. Chờ xác nhận bước thực hành.`
          : `Đã thả: ${content.registry.get(candidate.objectId).label}. Vị trí được khôi phục; chưa xác nhận bước thực hành.`;
      } } : null,
      onFeedback(event) {
        feedback.push(event); status.textContent = event.selectedLabel ? `Đã chọn: ${event.selectedLabel}`
          : event.hoverLabel ? `Dụng cụ: ${event.hoverLabel}` : 'Chọn một dụng cụ để xem tên. Cảnh mô phỏng kiểm thử.';
      } });
    function register() {
      for (const [id, entry] of content.registry) selection.registerInteractable({ id, object: entry.object,
        ownerId: 'onion-epidermis', ownership: 'scene', capabilities: { select: true, drag: enableDrag && movable.has(id) } });
    }
    function mount() { selection.mount(); register(); }
    function leaveLab() {
      selection.dispose(); snapController?.dispose();
      if (snapController) canvas.removeEventListener('webglcontextlost', snapController.dispose);
      engine.dispose(); section.remove();
      window.removeEventListener('hashchange', leaveLab);
      EventTarget.prototype.addEventListener = add; EventTarget.prototype.removeEventListener = remove;
    }
    function pointFor(id) {
      const object = content.registry.get(id).object, rect = canvas.getBoundingClientRect();
      engine.scene.updateMatrixWorld(true); engine.camera.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(object), points = [box.getCenter(new THREE.Vector3())];
      object.traverse((mesh) => { if (mesh.geometry) { mesh.geometry.computeBoundingSphere(); points.push(mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld)); } });
      for (const point of points) {
        const p = point.project(engine.camera), x = rect.left + (p.x + 1) / 2 * rect.width, y = rect.top + (1 - p.y) / 2 * rect.height;
        if (selection.pick(x, y)?.objectId === id) return { x, y };
      }
      throw Error(`No visible point for ${id}`);
    }
    window.addEventListener('hashchange', leaveLab);
    window.__selectionHarness = { selection, engine, canvas, controls, renderer, content, disabled, events, feedback,
      listeners, frames, counts, helpers, section, mount, register, leaveLab, pointFor, candidates, movable,
      snap: snapController, snapIntents, occupied,
      expected: { geometry: modelGeometry.size, materials: modelMaterial.size },
      materialsStable: () => materials.every(([object, material]) => object.material === material)
        && colors.every(([material, color, opacity]) => material.color?.getHex() === color && material.opacity === opacity) };
    mount(); scrollTo(0, 0);
  }, { enableDrag: drag, enableSnap: snap });
}
