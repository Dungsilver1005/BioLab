# HANDOFF — Three.js vendor build verification (2026-12-05)

- User scope: FIX THREE.JS VENDOR BUILD MISSING ON VERCEL, Task 1–3 only.
- Branch fix/3d-production-loading; initial HEAD289efa5, initial worktree clean.
- VENDORFIX-T01/T02/T03 DONE; no application/build/dependency source changes needed.
- Contrary to the supplied premise, scripts/build-vendor.mjs already bundles Three
  0.187.0 + OrbitControls into public/vendor/three.js and copies three.LICENSE.
- Existing Chart bundle/licenses and vercel.json buildCommand remain unchanged.
- Historical root cause: ignored/untracked Three output and missing deployment build;
  earlier fix already present locally. This run does not verify the hosted version.
- npm.cmd ci --include=dev PASS after sandbox npm-cache EPERM retry with escalation.
- npm.cmd run build:vendor PASS; chart208469B, three769439B, all licenses present.
- Empty-output rebuild from the same script PASS in ignored .cache directory.
- ESM exact exports THREE/OrbitControls, revision187, shared core, no external imports,
  Chart scatter, exact copied Three license and scene-engine relative import PASS.
- npm.cmd test: 193 PASS, 0 FAIL, 0 SKIP; git diff --check PASS.
- Python tests/python/test_app.py: 58 PASS; no Atlas/database used.
- Chrome vendor3d PASS: same-origin HTTP200/ESM/Chart, lazy load/private404.
- Chrome production-loading PASS: 10/10 labs actual WebGL draws, preview/practice,
  remount/reset/dispose/2D; zero CSP violations/module failures/rejections/mutations.
- Chrome photosynthesis PASS: 2D Chart/trials/CO2/limits/reset/keyboard/390/320/cleanup.
- Loopback offline CDN/CSP server5071 stopped after checks.
- Files changed this run: STATUS.md, HANDOFF.md, docs/tasks/vendor-build-verification.md.
- Logs/results/screenshots remain ignored under test-results/; fresh build under .cache/.
- No deploy/commit/push/merge/Atlas/env/stack/import-path changes this run.
- Old PROD3D-P01/P04 hosted gates remain BLOCKED; previous Preview SSO restriction
  not rechecked or bypassed. Prior evidence: docs/tasks/production-3d-loading-EVIDENCE.md.
- Next deployment step: review existing fix, verify authenticated Preview, merge through
  the existing production workflow, then check vendor200/JS MIME/10 hosted labs.
- Prior P07 Atlas gate stays DEFERRED/BLOCKED, P08 offlineDONE, P09 NOT READY.
