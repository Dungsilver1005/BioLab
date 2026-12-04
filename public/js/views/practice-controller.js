// Lazy lifecycle only. The loaded adapter uses the supplied existing controller.
import { reportSceneFailure } from './scene-diagnostics.js';
export function createPracticeController({ container, controller, load, onChange = () => {}, failureMessage = () => 'Chưa thể hiển thị 3D. Bạn có thể tiếp tục thực hành 2D.' }) {
  let generation = 0, disposed = false, active = false, view;
  function release() {
    const old = view; view = undefined;
    try { old?.dispose(); } catch (error) { reportSceneFailure(error, 'practice dispose'); }
  }
  function select2d(message = '') { if (disposed) return; generation++; active = false; release(); onChange({ active: false, loading: false, message }); }
  async function select3d() {
    if (disposed || active) return;
    const token = ++generation; active = true; onChange({ active: true, loading: true, message: '' });
    const live = () => !disposed && token === generation;
    try {
      const module = await load(); if (!live()) return;
      const next = module.mountPracticeView(container, { controller, onFatal(error) { if (live()) { reportSceneFailure(error, 'practice runtime'); select2d(failureMessage(error)); } } });
      if (!live()) { next?.dispose(); return; }
      view = next; onChange({ active: true, loading: false, message: '' });
    } catch (error) { if (live()) { reportSceneFailure(error, 'practice load/mount'); select2d(failureMessage(error)); } }
  }
  return Object.freeze({ select2d, select3d,
    dispose() { if (disposed) return; disposed = true; generation++; active = false; release(); } });
}
