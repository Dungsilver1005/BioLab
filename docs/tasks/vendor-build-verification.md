# Three.js vendor build — verification, 2026-12-05

Scope: user Task 1 (vendor build), Task 2 (required checks), Task 3 (3D/2D
regression). All three DONE locally. No deployment, commit, push or Atlas access.

## Finding / Task 1

Initial branch `fix/3d-production-loading`, HEAD `289efa5`, clean worktree.
The supplied premise that the script only builds Chart.js does not match this
checkout: `scripts/build-vendor.mjs` already bundles Three.js and OrbitControls
with esbuild into one self-contained ESM, exports `THREE` and `OrbitControls`,
copies `three.LICENSE`, and links `three.js.LEGAL.txt`. Chart.js and its licenses
are preserved. Both package.json and package-lock.json pin Three.js `0.187.0`.
No source or dependency changes are necessary.

Historical missing-output cause and previous fix are recorded in
[production loading evidence](production-3d-loading-EVIDENCE.md): the Three
bundle is ignored/untracked, and deployment previously lacked a generation
step. The current `vercel.json` already has
`npm ci --include=dev && npm run build:vendor`. This run verifies local build
and runtime; it does not establish which code production currently serves.

## Required checks / Task 2

- `npm.cmd ci --include=dev`: PASS, exit 0. First sandbox attempt failed with
  npm-cache EPERM; the authorized escalated retry succeeded. Windows npm.cmd
  avoids the host PowerShell execution policy blocking npm.ps1.
- `npm.cmd run build:vendor`: PASS, exit 0. Generated `public/vendor/chart.js`
  (208469 bytes) and `public/vendor/three.js` (769439 bytes).
- Node ESM smoke: PASS. Exact module keys `OrbitControls`, `THREE`;
  `THREE.REVISION === '187'`; Scene/OrbitControls functions;
  `OrbitControls.prototype instanceof THREE.Controls`; Chart scatter registered.
  No unresolved external ESM imports in the Three bundle.
- Licenses present/nonempty: chart.LICENSE.md, color.LICENSE, three.LICENSE,
  chart.js.LEGAL.txt, three.js.LEGAL.txt. Three license exactly matches the
  installed package LICENSE.
- Fresh-output check: PASS. Used the existing script with only its output
  redirected to initially empty `.cache/vendor-build-verify-1796444139912/`;
  both resulting modules imported successfully with licenses present. The
  temporary runner resolves paths against the original script. No cached
  vendor output was used as build input.
- `npm.cmd test`: **193 PASS, 0 FAIL, 0 SKIP**, exit 0.
- `git diff --check`: PASS, exit 0.

## Regression / Task 3

- Scene Engine import remains `../../../vendor/three.js`; resolving it from
  public/js/simulation3d/core/scene-engine.js points to public/vendor/three.js.
- `.venv/Scripts/python.exe -m pytest tests/python/test_app.py -q
  -p no:cacheprovider --basetemp=.cache/pytest-vendor-build`: **58 PASS**.
- Existing `scripts/serve-production-static.py` served loopback port5071 with
  production CSP/public CDN layout and offline Flask APIs. No DB access.
- `node tests/e2e/vendor3d.mjs`: PASS, local vendor HTTP200/JavaScript MIME,
  browser ESM/shared core/Chart/lazy loading/same-origin/private-path404.
- `node tests/e2e/production-loading.mjs`: PASS **10/10 labs**, real WebGL draws
  for preview and practice, 2D switching, remount/camera reset/disposal; zero
  CSP violations, unhandled rejections, failed modules or mutation requests.
- `node tests/e2e/photosynthesis.mjs`: PASS, 2D chart/trials/CO2/limits/reset,
  keyboard/mobile390/320/cleanup.
- Browser environment: BIOLAB_BASE_URL=http://127.0.0.1:5071;
  BIOLAB_PLAYWRIGHT_MODULE points to preinstalled playwright-core1.60.0
  `.pnpm/playwright-core@1.60.0/node_modules/playwright-core/index.mjs`.
  Top-level playwright import was unavailable; direct installed core worked.
- Ignored logs: test-results/vendor-build-npm-test.log,
  vendor-build-production-loading.log, vendor-build-photosynthesis.log.
  Browser JSON/screenshots use existing production-loading result paths.
  Server stopped after checks.

## Changes and remaining hosted gate

Only this evidence file, STATUS.md and HANDOFF.md change in this run. Generated
Three assets remain ignored; regenerated tracked Chart assets have no diff.
No import path, architecture, framework, version or application changes.

Existing PROD3D-P01/P04 hosted gates stay BLOCKED. Next: review the existing fix,
verify authenticated Preview, merge/deploy through the existing project when
authorized, then check `/vendor/three.js` returns JavaScript200 and all ten
production labs initialize. No hosted claim or deployment was made this run.
