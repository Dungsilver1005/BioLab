import { THREE, OrbitControls } from '../../../vendor/three.js';

export class SceneEngineError extends Error {
  constructor(code, cause) {
    super('Không thể hiển thị cảnh 3D. Bạn vẫn có thể sử dụng chế độ 2D.', { cause });
    this.name = 'SceneEngineError';
    this.code = code;
  }
}

// Owned roots transfer exclusive ownership of ALL descendant GPU resources.
// Shared resources must use mountContent(root, { owned: false }); their caller
// disposes them after all consumers finish. No texture image/ImageBitmap is closed.
function disposeContent(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const visited = new Set();
  function findTextures(value) {
    if (!value || typeof value !== 'object' || visited.has(value)) return;
    visited.add(value);
    if (value.isTexture) { textures.add(value); return; }
    if (Array.isArray(value)) value.forEach(findTextures);
    else if (Object.getPrototypeOf(value) === Object.prototype) Object.values(value).forEach(findTextures);
  }
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of [object.material].flat().filter(Boolean)) {
      materials.add(material);
      Object.values(material).forEach(findTextures);
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
}

/**
 * Reusable Y-up scene; no application/router/reducer dependencies.
 * options: background, maxPixelRatio (capped at 2), onError(error),
 * onFrame(nowMs) in the existing loop, onDispose() before borrowed consumers lose content.
 * Third argument is a narrow platform seam for lifecycle tests, not an app API.
 * Init errors throw SceneEngineError; terminal runtime errors dispose then notify.
 * scene/camera are exposed for inspection. Mount content through mountContent only.
 */
export function createSceneEngine(container, options = {}, platform = {}) {
  const document = container?.ownerDocument;
  const window = document?.defaultView;
  if (!window || typeof container.appendChild !== 'function') throw new SceneEngineError('INVALID_CONTAINER');
  const requestFrame = platform.requestFrame ?? window.requestAnimationFrame.bind(window);
  const cancelFrame = platform.cancelFrame ?? window.cancelAnimationFrame.bind(window);
  let context;
  const createRenderer = platform.createRenderer ?? ((canvas) => {
    context = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!context) throw new SceneEngineError('WEBGL_UNAVAILABLE');
    return new THREE.WebGLRenderer({ canvas, context, antialias: true });
  });
  const createControls = platform.createControls ?? ((camera) => new OrbitControls(camera));
  const Observer = platform.ResizeObserver ?? window.ResizeObserver;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.background ?? 0xf1f5f9);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.up.set(0, 1, 0);
  camera.position.set(7, 6, 9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x64748b, 2));
  const sunlight = new THREE.DirectionalLight(0xffffff, 3);
  sunlight.position.set(4, 8, 5);
  scene.add(sunlight);

  let renderer, controls, observer, frame = null, disposed = false, visible = false, initialized = false;
  let content = null, owned = true;
  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-label', 'Cảnh mô phỏng 3D');
  // Capture renderer-owned canvas listeners, including partial construction failure.
  const rendererListeners = [];
  const addListener = canvas.addEventListener;
  function stop() {
    if (frame !== null) cancelFrame(frame);
    frame = null;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    stop();
    try { options.onDispose?.(); } catch { /* Consumer cleanup cannot prevent owner cleanup. */ }
    observer?.disconnect();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', visibilityChanged);
    canvas.removeEventListener('webglcontextlost', contextLost);
    controls?.dispose();
    for (const args of rendererListeners) canvas.removeEventListener(...args);
    if (content) {
      content.removeFromParent();
      if (owned) disposeContent(content);
      content = null;
    }
    scene.clear();
    renderer?.dispose();
    // Each instance creates its own canvas/context; never used with a shared context.
    if (renderer) renderer.forceContextLoss();
    else context?.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  }
  function fail(error) {
    dispose();
    // A consumer's notification must not turn a WebGL failure into an app crash.
    try { options.onError?.(error); } catch { /* terminal notification only */ }
  }
  function contextLost(event) {
    event.preventDefault();
    fail(new SceneEngineError('WEBGL_CONTEXT_LOST'));
  }
  function schedule() {
    if (!disposed && visible && !document.hidden && frame === null) frame = requestFrame(render);
  }
  function render(nowMs) {
    frame = null;
    if (disposed || !visible || document.hidden) return;
    try {
      controls.update();
      options.onFrame?.(Number.isFinite(nowMs) ? nowMs : window.performance?.now?.() ?? 0);
      if (disposed) return;
      renderer.render(scene, camera);
      schedule();
    } catch (cause) { fail(new SceneEngineError('RENDER_FAILED', cause)); }
  }
  function resize() {
    if (disposed) return;
    try {
      const width = container.clientWidth, height = container.clientHeight;
      visible = width > 0 && height > 0;
      if (!visible) { stop(); return; }
      const cap = Number.isFinite(options.maxPixelRatio) ? Math.max(1, Math.min(options.maxPixelRatio, 2)) : 2;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      schedule();
    } catch (cause) {
      if (!initialized) throw cause;
      fail(new SceneEngineError('RESIZE_FAILED', cause));
    }
  }
  function visibilityChanged() {
    if (document.hidden) stop();
    else schedule();
  }
  function resetCamera() {
    if (disposed) return;
    controls.reset();
    controls.update();
  }
  function configureCamera(config) {
    if (disposed || !config) return;
    const { position, target } = config;
    if (![position, target].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) throw new SceneEngineError('INVALID_CAMERA');
    camera.position.set(...position);
    controls.target.set(...target);
    controls.update();
    controls.saveState();
  }
  function mountContent(root, ownership = {}) {
    if (disposed) throw new SceneEngineError('ENGINE_DISPOSED');
    if (!root?.isObject3D || root === scene || root === camera || (root !== content && root.parent)) {
      throw new SceneEngineError('INVALID_CONTENT');
    }
    if (root === content) return;
    if (content) {
      content.removeFromParent();
      if (owned) disposeContent(content);
    }
    content = root;
    owned = ownership.owned !== false;
    scene.add(root);
  }

  try {
    canvas.addEventListener = function (...args) {
      rendererListeners.push(args);
      return addListener.apply(this, args);
    };
    try { renderer = createRenderer(canvas); }
    finally { canvas.addEventListener = addListener; }
    controls = createControls(camera, canvas);
    controls.connect?.(canvas);
    controls.target.set(0, 0.5, 0);
    controls.enablePan = false;
    // No residual damping delta on reset; basic one-finger rotate/two-finger zoom.
    controls.enableDamping = false;
    controls.minDistance = 4;
    controls.maxDistance = 22;
    controls.minPolarAngle = Math.PI / 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minAzimuthAngle = -Math.PI;
    controls.maxAzimuthAngle = Math.PI;
    controls.update();
    controls.saveState();
    canvas.addEventListener('webglcontextlost', contextLost);
    document.addEventListener('visibilitychange', visibilityChanged);
    if (Observer) {
      observer = new Observer(resize);
      observer.observe(container);
    } else window.addEventListener('resize', resize);
    container.appendChild(canvas);
    resize();
    initialized = true;
    return { scene, camera, mountContent, configureCamera, resetCamera, resize, dispose,
      getInteractionContext: () => disposed ? null : Object.freeze({ scene, camera, domElement: canvas, controls }) };
  } catch (cause) {
    dispose();
    throw cause instanceof SceneEngineError ? cause : new SceneEngineError('INITIALIZATION_FAILED', cause);
  }
}
