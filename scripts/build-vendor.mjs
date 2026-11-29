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
