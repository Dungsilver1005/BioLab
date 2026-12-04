import { build } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const output = new URL('../public/vendor/', import.meta.url);
await mkdir(output, { recursive: true });
await build({
  absWorkingDir: root,
  stdin: { contents: "export { default as Chart } from 'chart.js/auto';", resolveDir: root, sourcefile: 'chart-entry.js' },
  bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'external',
  outfile: fileURLToPath(new URL('chart.js', output)),
});
await copyFile(new URL('../node_modules/chart.js/LICENSE.md', import.meta.url), new URL('chart.LICENSE.md', output));
await copyFile(new URL('../node_modules/@kurkle/color/LICENSE', import.meta.url), new URL('color.LICENSE', output));
console.log('Built public/vendor/chart.js (ES module, local assets only).');

// Core and controls resolve through the same package in one ESM bundle.
// Future 3D modules must import this shared vendor, only when 3D is requested.
await build({
  absWorkingDir: root,
  stdin: {
    contents: "export * as THREE from 'three'; export { OrbitControls } from 'three/addons/controls/OrbitControls.js';",
    resolveDir: root,
    sourcefile: 'three-entry.js',
  },
  bundle: true, format: 'esm', target: 'es2022', minify: true, legalComments: 'linked',
  outfile: fileURLToPath(new URL('three.js', output)),
});
await copyFile(new URL('../node_modules/three/LICENSE', import.meta.url), new URL('three.LICENSE', output));
console.log('Built public/vendor/three.js (THREE + OrbitControls, ES module, local assets only).');
