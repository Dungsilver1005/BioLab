import test from 'node:test';
import assert from 'node:assert/strict';
import { createPreviewController } from '../../public/js/views/lab-mode-view.js';
import { createPracticeController } from '../../public/js/views/practice-controller.js';

test('preview/practice imports and runtime failures log Error/message/stack and preserve causes', async (t) => {
  const logs = [];
  t.mock.method(console, 'error', (...args) => logs.push(args));
  for (const mode of ['preview', 'practice']) {
    for (const reason of [undefined, null, 'module unavailable', new TypeError('module unavailable')]) {
      const states = [];
      const options = { container: {}, load: () => Promise.reject(reason), onChange: (s) => states.push(s) };
      const c = mode === 'preview' ? createPreviewController(options) : createPracticeController(options);
      await c.select3d();
      const [message, error] = logs.at(-1);
      assert.match(message, /load\/mount/); assert.ok(error instanceof Error);
      assert.ok(error.message); assert.match(error.stack, /Error/);
      if (reason instanceof Error) assert.equal(error, reason);
      else assert.equal(error.cause, reason);
      assert.ok(states.at(-1).message.includes('2D'));
      c.dispose();
    }
    let fail;
    const cause = new Error('original render stack');
    const load = async () => mode === 'preview' ? {
      createSceneEngine(_host, options) { fail = options.onError; return { mountContent() {}, dispose() {} }; },
      createContent: () => ({ root: {} }),
    } : { mountPracticeView(_host, options) { fail = options.onFatal; return { dispose() {} }; } };
    const c = mode === 'preview' ? createPreviewController({ container: {}, load }) : createPracticeController({ container: {}, load });
    await c.select3d(); fail({ code: 'BRIDGE_VISUAL_FAILED', message: 'Visual failure', cause });
    assert.equal(logs.at(-1)[1].cause, cause);
    assert.match(logs.at(-1)[0], /runtime.*BRIDGE_VISUAL_FAILED/);
    c.dispose();
  }
});

test('throwing dispose cannot reject mode switches or prevent teardown', async (t) => {
  const logs = []; t.mock.method(console, 'error', (...args) => logs.push(args));
  const dispose = () => { throw new Error('cleanup failure'); };
  const preview = createPreviewController({ container: {}, load: async () => ({ createSceneEngine: () => ({ dispose, mountContent() {} }), createContent: () => ({ root: {} }) }) });
  const practice = createPracticeController({ container: {}, load: async () => ({ mountPracticeView: () => ({ dispose }) }) });
  for (const c of [preview, practice]) { await c.select3d(); c.select2d(); c.dispose(); }
  assert.equal(logs.length, 2); assert.ok(logs.every(([m, e]) => m.includes('dispose') && e.stack.includes('cleanup failure')));
});
