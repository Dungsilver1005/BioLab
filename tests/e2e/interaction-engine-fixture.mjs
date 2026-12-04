import { readFile } from 'node:fs/promises';

// Explicit test-only source bridge: local Flask's public whitelist is unchanged.
// No route, UI control or production adapter imports the interaction module yet.
export async function installInteractionHarness(page) {
  const source = await readFile(new URL('../../public/js/simulation3d/core/interaction-engine.js', import.meta.url), 'utf8');
  await page.route('**/js/simulation3d/core/interaction-engine.js', (route) => route.fulfill({ contentType: 'text/javascript', body: source }));
  await page.evaluate(async () => {
    const { THREE, OrbitControls } = await import('/vendor/three.js');
    const { createSceneEngine } = await import('/js/simulation3d/core/scene-engine.js');
    const { createOnionWorkbench } = await import('/js/simulation3d/experiments/onion-workbench.js');
    const { createInteractionEngine } = await import('/js/simulation3d/core/interaction-engine.js');
    const section = document.createElement('section');
    section.id = 'interaction-harness';
    section.style.cssText = 'width:90%;height:440px;margin:auto';
    document.body.prepend(section);
    const content = createOnionWorkbench(), events = [], listeners = [];
    const counts = { renders: 0, rendererDisposals: 0, controlsDisposals: 0, geometryDisposals: 0, materialDisposals: 0 };
    const geometry = new Set(), materials = new Set();
    content.root.traverse((object) => {
      if (object.geometry) geometry.add(object.geometry);
      for (const material of [object.material].flat().filter(Boolean)) materials.add(material);
    });
    geometry.forEach((g) => g.addEventListener('dispose', () => counts.geometryDisposals++));
    materials.forEach((m) => m.addEventListener('dispose', () => counts.materialDisposals++));
    let canvas, controls, renderer;
    const sceneEngine = createSceneEngine(section, {}, {
      createRenderer(element) {
        canvas = element;
        renderer = new THREE.WebGLRenderer({ canvas, context: canvas.getContext('webgl2'), antialias: true });
        const render = renderer.render.bind(renderer), dispose = renderer.dispose.bind(renderer);
        renderer.render = (...args) => { counts.renders++; return render(...args); };
        renderer.dispose = () => { counts.rendererDisposals++; dispose(); };
        return renderer;
      },
      createControls(camera) {
        controls = new OrbitControls(camera);
        const dispose = controls.dispose.bind(controls);
        controls.dispose = () => { counts.controlsDisposals++; dispose(); };
        return controls;
      },
    });
    sceneEngine.mountContent(content.root);
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const canvasAdd = canvas.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      if (/\/core\/interaction-engine\.js/.test(new Error().stack) && !listeners.some((r) => r.target === this && r.type === type && r.fn === fn)) listeners.push({ target: this, type, fn });
      return add.call(this, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      const i = listeners.findIndex((r) => r.target === this && r.type === type && r.fn === fn);
      if (i >= 0) listeners.splice(i, 1);
      return remove.call(this, type, fn, options);
    };
    // Scene Engine restores an own addEventListener after renderer construction.
    // Include that canvas in the observer; do not mistake it for missing listeners.
    canvas.addEventListener = EventTarget.prototype.addEventListener;
    const dependencies = { scene: sceneEngine.scene, camera: sceneEngine.camera, domElement: canvas, controls,
      adapter: { onIntent(event) { events.push(event); } } };
    const interaction = createInteractionEngine(dependencies);
    function register() {
      for (const [id, entry] of content.registry) interaction.registerInteractable({ id, object: entry.object,
        ownerId: 'onion-epidermis', ownership: 'scene', capabilities: { select: true, drag: id === 'glass-slide' } });
    }
    function leaveMode() { interaction.unmount(); }
    function leaveLab() {
      interaction.dispose(); // Release borrowed references before their owner.
      sceneEngine.dispose(); section.remove();
      window.removeEventListener('hashchange', leaveLab);
      canvas.addEventListener = canvasAdd;
      EventTarget.prototype.addEventListener = add; EventTarget.prototype.removeEventListener = remove;
    }
    window.addEventListener('hashchange', leaveLab);
    window.__interactionHarness = { interaction, sceneEngine, canvas, controls, renderer, content, events, counts,
      listeners, register, leaveMode, leaveLab, createOther: () => createInteractionEngine(dependencies),
      expected: { geometry: geometry.size, materials: materials.size } };
    interaction.mount(); register();
  });
}
