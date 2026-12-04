# HANDOFF — production 3D loading fix (2026-12-05)

- User scope P01–P05; branch fix/3d-production-loading from freshly fetched origin/main9b26d35.
- Initial worktree clean; no merge/deploy/Atlas/env/dependency/reducer/grade/auth changes.
- P01 BLOCKED hosted gate: Three vendor exists locally but ignored/untracked; Vercel lacked buildCommand.
- Fix: vercel.json runs npm ci --include=dev && npm run build:vendor; Flask/public CDN layout retained.
- P02 DONE: specimen SVG inline style and canvas sizing become CSS classes; CSP unchanged.
- P03 DONE: preview/practice import/runtime/dispose log Error/message/stack/code/cause;
  bridge/view preserve original causes; undefined/null/string rejection tests PASS.
- Original production undefined rejection has no precise supplied callsite; not claimed reproduced.
- P04 BLOCKED hosted gate; all required LOCAL regressions PASS.
- npm ci/build PASS; clean-output vendor build/import PASS; Three187/shared OrbitControls.
- npm test193PASS; Python257PASS+40intentionalAtlasSKIP; static58PASS; diff-checkPASS.
- Browser19scripts finalPASS; 10/10 Preview+practice actual GPU draw calls/positive canvas/screenshot QA.
- Real GPU suite: vendorHTTP200/ESM/CSP0/rejections0/modulefailures0/mutations0.
- Remaining practice18groups + isolation19groups PASS; 2D10lab/parity/reset/resume/dispose/touch PASS.
- Student persistence/resume/retry use protocol mocks; real Atlas NOT RUN.
- Harness CSP timeout fixed with same-origin test CSS; invalid unprepared40x test action removed;
  full specimen40x workflow stays tested. Failure injection asserts expected diagnostics.
- P05 DONE: code commit2b2949e pushed to origin/fix/3d-production-loading; remote SHA verified.
- Production https://bio-lab-five.vercel.app confirmed root200/Chart200/Three404 before fix.
- vercel build --prod blocked: project_settings_required; no linked .vercel/project.json.
- Automatic Vercel Preview build2b2949e SUCCESS; inspector5GGBBHgTdWZyXAREoER8zFma1SuH.
- Preview branch alias redirects root/vendor requests to Vercel SSO (HTML login, not JS200).
- Production recheck stillThree404; fixed hosted rendering NOT VERIFIED. No security bypass.
- No production secret pull/new project/manual deployment. Next: authenticated Preview verification,
  review/merge/deploy through existing Vercel project, rerun hosted10lab.
- Prior P07 Atlas gate stays DEFERRED/BLOCKED, P08 offlineDONE, P09 remains NOT READY.
- Full changed-file list/commands/limits: docs/tasks/production-3d-loading-EVIDENCE.md.
- Ignored artifacts: test-results/production-*.log/png/json and existing suite result paths.
- Own loopback offline CDN/CSP server5071 stopped after checks (session44276 Ctrl+C).
