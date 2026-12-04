# Production 3D loading — 2026-12-05

User scope: P01–P05, branch `fix/3d-production-loading`, based on freshly fetched
`origin/main` at `9b26d35`. Working tree was clean before this task. No merge to
main, manual deployment, Atlas access or environment configuration changes.

## Findings and fixes

- **P01 / 404 confirmed remotely:** read-only requests to
  `https://bio-lab-five.vercel.app/` returned root200, Chart200, specimen JS200,
  Three404. `public/vendor/three.js` exists locally (769439 bytes), but
  `git ls-files public/vendor` lists only the four Chart files. `.gitignore`
  excludes `public/vendor/`; there is no `.vercelignore`. `vercel.json` had no
  build command/output override, and package.json has only `build:vendor`, not
  an automatic `build` script. The Three bundle was therefore absent from the
  source deployment, with no repository build step to generate it.
- Added `buildCommand: npm ci --include=dev && npm run build:vendor` so both
  vendor bundles/licenses are generated from the pinned lockfile. Keep Flask
  preset and its `public/` static CDN layout; do not add Flask production static
  routes or override outputDirectory. See the official
  [Flask build/static documentation](https://vercel.com/docs/frameworks/backend/flask).
- All app imports resolve to `/vendor/three.js`. The existing esbuild pipeline
  bundles Three0.187.0 and OrbitControls into one ESM with shared core. A build
  into a fresh `.cache/production-vendor-clean-*` directory, with no prior
  vendor assets, successfully imported the resulting Three187/OrbitControls.
  No external ESM/CDN imports or dependency version changes were needed.
- **P02 / CSP:** specimen-view line40 wrote an SVG `style` attribute using
  innerHTML. Replaced blur/zoom/origin with stylesheet classes. Scene canvas
  sizing/display now also use a stylesheet class. Keep security headers
  unchanged, including `style-src 'self'`, without unsafe-inline. Remaining
  cursor/touch-action CSSOM property assignments (selection/OrbitControls) were
  exercised under the same policy and generated zero CSP violations.
- **P03 / diagnostics:** preview/practice load and runtime catches previously
  discarded their errors; bridge visual catches lost the original cause and
  view fatal callbacks replaced it with a code-only object. Preserve causes,
  report an Error with message/stack/stage/code to the developer console, and
  normalize undefined/null/string rejections. Keep Vietnamese fallback UI and
  generation/dispose guards. Disposal failures are logged without rejecting
  mode switches. Unit tests exercise missing rejection values, runtime causes
  and throwing dispose. The original reported `Uncaught (in promise) undefined`
  could not be attributed to a precise production callsite from the supplied
  trace; do not claim that exact historical rejection was reproduced.

## Validation

- `npm.cmd ci --include=dev`: exit0, existing lockfile/dependencies unchanged.
- `npm.cmd run build:vendor`: PASS, both ESM bundles and licenses generated.
- Clean-output vendor build/import: PASS, Three revision187/shared controls.
- `npm.cmd test`: **193 PASS, 0 FAIL, 0 SKIP**.
- `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider
  --basetemp=.cache/pytest-production-loading-final`: **257 PASS, 40 SKIP**.
  Atlas tests intentionally remain offline; no persistence certification.
- `tests/python/test_app.py`: **58 PASS** including new diagnostic static path.
- Browser command: set `BIOLAB_BASE_URL=http://127.0.0.1:5071`, set
  `BIOLAB_PLAYWRIGHT_MODULE` to the preinstalled playwright-core1.60.0, run
  `node tests/e2e/<suite>.mjs` against
  `.venv/Scripts/python.exe scripts/serve-production-static.py`.
  This loopback server serves public as the CDN would, applies the actual
  vercel.json security headers to all responses, and uses the existing Flask
  factory with LOCAL_PUBLIC=false/persistence=false for offline APIs.
  **It does not emulate/certify the Vercel builder or cloud runtime.**
- `production-loading`: PASS **10/10** Preview+practice real GPU draw calls,
  positive canvas sizes, mode switching/remount/camera reset/dispose, vendor
  HTTP200/ESM187/shared controls, specimen blur/zoom CSS. No module failures,
  CSP violations, unhandled rejection or mutation requests. No app/renderer
  module replacement in this suite. Ten practice screenshots visually reviewed
  via `test-results/production-loading-contact.png`.
- Existing `all-labs-3d`: PASS **10/10**, desktop/mobile/touch/state/camera/
  context loss/repeated cycles/lazy imports/cleanup, 1159 same-origin requests,
  zero unexpected errors. Exactly12 new diagnostics asserted for ten injected
  context losses and two injected init failures.
- `vendor3d`, `scene-engine`, `onion-workbench`, `interaction-engine`, `selection`,
  `drag`, `snap`, `effects`, `bridge`, `lab-modes`, `onion-practice`: PASS.
- `remaining-practice`: PASS18groups (nine labs mouse1440/touch390/320),
  wrong+happy/full2Dparity/95or100/reset/happy100/modes/zeroIO/console/cleanup.
- `practice-isolation`: PASS19groups, nine sequential lab routes/back/forward/
  camera/remount/cleanup + nine student protocol mocks (exact retry/one-log/
  pending modes/contextloss/2D continuation) + nine asset-failure fallbacks.
  Student resume/retry here uses explicit protocol mocks, not real Atlas.
- `phase04` (seven expanded2D labs), `phase02` (three original2D labs),
  `photosynthesis`, `phase01`: PASS. **19 browser scripts have final PASS runs**
  including the new production-loading suite; no mandatory local check omitted.
- Logs, screenshots and JSON are ignored artifacts in `test-results/production-*`
  and the existing suites' result paths.

### Test failures investigated

- The new browser test initially attempted to set40× before preparing a
  specimen. The reducer correctly rejected it. Removed that invalid test action;
  the full specimen preparation/focus/40× paths remain in remaining-practice.
- Old onion-workbench harness injected a `<style>` tag, blocked by production
  CSP, causing its responsive square-canvas wait to time out. Its test stylesheet
  now loads from a same-origin Playwright-intercepted URL; unchanged assertions
  pass with production CSP. No production test routes or relaxed CSP added.
- Failure-injection browser tests now separately assert expected new error
  diagnostics; they continue to reject unexpected page/console errors.

## Git / hosted build / runtime gate

- Code committed as `2b2949e61e8d3ec764b2809cf92691e9887e989e`, pushed to
  `origin/fix/3d-production-loading`. `git ls-remote` verified the remote SHA.
- Push triggered the existing Vercel integration. GitHub's public commit status
  context `Vercel` changed from pending to **success**, description
  `Deployment has completed`. This confirms an actual hosted Preview build,
  not just a local vendor build. [Deployment inspector](https://vercel.com/dungsilver1005s-projects/bio-lab/5GGBBHgTdWZyXAREoER8zFma1SuH).
- The branch alias
  `https://bio-lab-git-fix-3d-production-loading-dungsilver1005s-projects.vercel.app/`
  redirects unauthenticated root and vendor probes to Vercel login/SSO.
  Following redirects returns HTML200, **not** a JavaScript200 asset response;
  hosted runtime/ESM/3D rendering cannot be certified from this session.
- Production recheck `https://bio-lab-five.vercel.app/vendor/three.js` remains404:
  no merge to main or Production promotion was performed.

### Remaining gate — BLOCKED

`vercel build --prod --global-config .cache/vercel-cli` returned
`project_settings_required`: no linked `.vercel/project.json`/project settings.
No automatic pull of production secrets, new project, deployment or merge was
performed. The automatic Preview build above succeeded without a local project
link; **fixed hosted runtime rendering and a Production deployment are NOT
verified**. Use an authorized authenticated Preview session for runtime checks,
then review/merge/deploy through the existing project and rerun the read-only
HTTP/CSP/10lab checks against Production. Do not weaken Preview protection. The
production-loading browser suite issues only GETs and guest-local lab actions.

## Changed files

- `vercel.json`, `README.md`: explicit reproducible vendor deployment build.
- `public/js/views/specimen-view.js`, `public/css/styles.css`,
  `public/js/simulation3d/core/scene-engine.js`: CSP-compatible specimen/canvas.
- `public/js/views/scene-diagnostics.js`, `lab-mode-view.js`,
  `practice-controller.js`: load/runtime/dispose diagnostics and fallback.
- `public/js/simulation3d/core/experiment-bridge.js`,
  `public/js/simulation3d/views/practice-view.js`, `onion-practice-view.js`:
  preserve original visual failure causes.
- `backend/app.py`: local static allowlist for the diagnostic module only.
- `scripts/serve-production-static.py`: isolated offline CDN/CSP test server.
- `tests/js/scene-diagnostics.test.js`, `tests/python/test_app.py`,
  `tests/e2e/production-loading.mjs`: regression/diagnostic/static checks.
- `tests/e2e/onion-workbench-fixture.mjs`, `all-labs-3d.mjs`,
  `onion-practice.mjs`, `practice-isolation.mjs`: strict-CSP test harness and
  explicit expected diagnostics for deliberately injected WebGL failures.
- `docs/workflow/STATUS.md`, `HANDOFF.md`, this evidence file.

No reducer, grading, auth, API, DB, dependencies or lockfile changes.
