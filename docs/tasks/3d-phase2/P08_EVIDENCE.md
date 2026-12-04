# P08 — Offline implementation evidence

2026-12-05 · feature/3d-lab. User explicitly authorizes offline acceptance.

## Gate decision

`P07_OFFLINE_ACCEPTANCE`: PASS. Guest uses `createLocalTransport` → existing pure
reducer. 3D bridge dispatches through the same mounted `createLabController` as2D;
no Atlas, extra transport, new attempt or persistence is required for interaction.
Rerun `node --test tests/js/experiment-bridge.test.js tests/js/practice-view.test.js
tests/js/interaction-engine.test.js tests/js/snap.test.js`:46PASS/0FAIL/0SKIP.
Rerun `node tests/e2e/onion-practice.mjs` on offline5068:5groups PASS,
399requests/0unexpected errors. Mouse/touch, wrong order/geometry, full parity95,
happy100, reset/modes/cleanup/contextloss/fallback verified. Student case is a
protocol mock, never Atlas evidence. Raw: `test-results/d2-p08-pilot-gate.log`.

`P07_ATLAS_PERSISTENCE`: DEFERRED / NOT RUN per user. P07/T04 remain BLOCKED
for full persistence acceptance. This explicit scope exception allows P08 offline
implementation without marking P07 DONE or weakening any API/scoring rules.
P09 is outside scope and NOT READY pending separate review/gates.

## Sequential lab checkpoints

### T02 / L01 — protist-observation — DONE offline

Shared `practice-definition/session/view` compose the existing selection, snap,
effect controller and experiment bridge. Definitions reuse domain **shape** validators;
all sequence/grading remains in the original controller/reducer. Existing lab views
provide lab-specific controls, scope/records and keyboard tool alternatives, with
dispatch routed through the bridge. No extra controller/transport/attempt.

`protist-practice`: euglena/paramecium surface → slide.sample;
coverslip.surface → slide.sample; water.tip → slide.sample (WRONG_SAMPLE);
slide.surface → microscope.stage. Stage approach compensates horizontal bench drag;
an additional sample-loading approach lets changing specimen on the mounted slide
return to preparation only after reducer confirmation. Projection shrinks the selected
illustrative specimen onto the slide; cover/stage/focus/objective/observed[] match2D.
Both samples require10×coarse→40×fine→observe, then finish. No onion Observe shortcut.

`node --test tests/js/remaining-practice.test.js`:1PASS (all specimen fixture actions,
full snapshot/score parity, order/schema/reset/remount/dispose).
`node tests/e2e/remaining-practice.mjs protist-observation`:2PASS groups, mouse1440
and native CDP touch390/320. Wrong geometry0actions; SAMPLE_FIRST rejects; wrong+happy
score95 equals every reference snapshot and full native2D sequence; clean happy100;
mode2D/preview/practice retains state; reset/route cleanup/listener/RAF/GPU0;
0mutation requests/0unexpected console errors. Log `d2-p08-protist-browser.log`.
Browser first detected second-specimen stage-height mismatch; fixed with explicit
stage-loading approach and reran both inputs. Observer now accounts for real
AbortSignal listener removal, avoiding false leak counts from reused view controls.

### L02 — cell-comparison — DONE offline

`cell-comparison-practice`: leaf/animal sample → slide.sample, water (WRONG_SAMPLE),
coverslip → slide.sample, slide → microscope.stage. Uses actual .7scale microscope
and .73stage-loading compensation, .14scale sample mounted. Own biological drawings,
descriptions and observed[];10×coarse→40×fine→observe for each, then finish.
Same controller as2D, no new reducer/scoring or enforced specimen order.
Unit suite2PASS; `node tests/e2e/remaining-practice.mjs cell-comparison`:2PASS
mouse/touch390/320, native wrong geometry/order,95full2Dparity, clean100,
reset/modes/route/listeners/RAF/GPU0,0mutation/console errors.
Log `d2-p08-cell-browser.log`; screenshots `p08-cell-comparison-{mouse,touch}.png`.

### L03 — photosynthesis-light — DONE offline

`photosynthesis-practice`: draggable lamp.surface → light-scale.light_0/25/50/75/100
maps to exact set_light:{level}. Five setting marks and separate source/target anchors;
lamp layout/emissive follows confirmed light. CO₂ knob follows co2;0–10symbolic bubbles
follow latest recorded rate_index, never current unrecorded settings. Reuses actual
2D controls/Chart/table/budget; finish requires trials0/50/100 withCO₂100; cap10 unchanged.
Unit suite3PASS (including all CO₂/limit/schema fixtures); browser2groups PASS,
mouse+touch390/320, native lamp drag, INSUFFICIENT_TRIALS,95full2Dparity/reset/100,
modes/route cleanup/0console/0mutations. Log `d2-p08-photo-browser.log`.

### L04 — seed-germination — DONE offline

`germination-practice`: water-dropper.tip → control/test-tray.water maps configure_tray,
preserving the snapshot's temperature/oxygen. Existing controls set one condition,
start, advance_day, finish. Correct control/exactly1variable/lock/day5 unchanged.
Preview's four fixed sprouts hidden; ten addressable3Dsprouts per tray follow latest
history control_count/test_count exactly, with no new growth calculation.
Unit suite4PASS. Browser2groups PASS (mouse/touch390/320): NOT_STARTED wrong order,
change cold+native water drag, day0–5,95full2Dparity, reset/100/modes/cleanup0;
0mutations/console. Log `d2-p08-seed-browser.log`.

### L05 — stem-water-transport — DONE offline

`water-transport-practice`: two loose celery models → own cup.mouth;
red/blue dye.tip → either cup.mouth; scissors.surface → either cup.cut.
Both cup targets have explicit anchors; no eligibility inferred from snap. Projection
mounts stems only when cups.stem, hides sections until observed, and tints only water
and named xylem strands/vessels from dye/elapsed. Existing start/time/finish controls.
Unit suite5PASS. Browser2groups PASS: START_FIRST, mouse/touch placement/dye/wait2/
cutboth/finish;95full2Dparity/reset100/modes/390/320/cleanup0;0console/mutations.
Log `d2-p08-water-browser.log`. Shared session now retains original rest layout through
same-content remounts (WeakMap), with explicit reset geometry equality assertions.

### L06 — starch-digestion — DONE offline

`digestion-practice`: starch/amylase/water/iodine.dispense → control/test-tube.mouth,
eight pairs, separated mouths with stage-height approach. Sample hidden until starch,
then neutral/amber/blue_black from authoritative tube.color; no new chemistry calculation.
Existing temperature/incubate/finish controls and warm/cold/boiled logic unchanged.
Unit suite6PASS (including temperature/lock/iodine fixtures). Browser2groups PASS,
mouse/touch390/320 INCUBATE_FIRST; prepare both, controlwater/testamylase, warm/incubate,
iodineboth,95full2Dparity/reset100/modes/cleanup0/console0/mutations0.
Log `d2-p08-digestion-browser.log`.

### L07 — lung-ventilation — DONE offline

`ventilation-practice` + `practice-models.extractPart` reuse Day1 anatomy as separate
tube, balloons, membrane roots; chamber remains fixed. Explicit part anchors and
bench-height approaches; membrane has exposed grip after browser found installed
membrane occluded. Membrane→down/up setting marks dispatch move_diaphragm; seal controls
unchanged. Projection assembles confirmed parts, moves membrane and scales balloons
from air only. AIR_LEAK accepted, does not count closed-chamber observations.
Unit suite7PASS. Browser2groups PASS native mouse/touch390/320 assemble, wrong
ASSEMBLE_FIRST, accepted AIR_LEAK, close/down/up/finish;95full2Dparity/reset100,
modes/cleanup0/console0/mutations0. Log `d2-p08-lung-browser-final.log`.

### L08 — dna-complement — DONE offline

`dna-practice` + authored nucleotide tokens: four selectable reusable base sources
×six specific slots =24snap rules. Actual Day1 complementary mesh
centers provide anchors and height-compensated approach. Template visible; complementary
base segments and2/3hydrogen bonds hidden until corresponding pairs[i] confirmed.
Separate labels give index/template/antiparallel direction; original helix preview intact.
Unit suite8PASS. Browser2groups PASS mouse/touch390/320 WRONG_BASE, sixcorrectbases,
finish,95full2Dparity/reset100/modes/cleanup0/console0/mutations0.
Log `d2-p08-dna-browser.log`.

### L09 — mitosis-model — DONE offline

`mitosis-practice` + authored chromosome/spindle factories: four individual NST sources
→ own equator_1…4 anchors, spindle → cell anchor. Mother outline reuses Day1 model,
fixed preview chromosomes/spindle hidden. duplicate toggles single/X; aligned[] places
four; separated shows4single at each pole; divide hides mother and shows2daughters
with4single each. Daughter previews never appear before confirmed divide. Existing
duplicate/separate/divide controls, all order checks unchanged (2n=4 model, not human).
Unit suite9PASS. Browser2groups PASS mouse/touch390/320 DUPLICATE_FIRST,
duplicate/drag4/spindle/separate/divide;95full2Dparity/reset100/modes/cleanup0,
0console/mutations. Log `d2-p08-mitosis-browser.log`.

## T04 — registration / isolation — DONE offline

All10 canonical version1 labs opt in through lazy registry; unknown/prototype/version
IDs fail closed. Each config is separate; one shared controller/attempt is passed.
`node tests/e2e/practice-isolation.mjs`:19PASS groups (one nine-lab sequential
route/back-forward/camera/remount/cleanup group, nine protocol-mock retry groups,
nine deliberate asset-failure groups). Every new lab: commit-then503 with exact
explicit retry → one mock log/one attempt; pending mode change retains controller;
real WebGL context loss returns2D with identical confirmed state; next2D action works;
route cleanup listeners/RAF/GPU0. Deliberate module503 returns safe Vietnamese fallback,
no practice canvas, unchanged initialstate, next2D action works. Student mock uses
existing HTTP/CSRF transport and explicit in-memory local reducer, **not Atlas**.
Log `d2-p08-isolation.log`, structured `p08-isolation-results.json`.

Review found same-session reset needed an effect-generation reset when sequence
returns to0. Fixed presentation flag and added assertions on actual transforms,
visibility and child observations after reset; no business contract changed.

## T05 — final regression / acceptance — DONE offline

Final scope: **9/9 new labs,10/10 including pilot**. T01–T05 and L01–L09 DONE
under the user-authorized offline acceptance. P07 overall is still BLOCKED for
persistence; `P07_ATLAS_PERSISTENCE` remains DEFERRED. P09 was not executed.

| Executed command | Actual result / artifact |
|---|---|
| `npm.cmd test` |191PASS/0FAIL/0SKIP; `d2-p08-final-js.log` |
| `.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider` |256PASS/40intentional AtlasSKIP,6.46s; `d2-p08-final-python.log` |
| `npm.cmd run build:vendor` |PASS; no vendor content diff; `d2-p08-final-build.log` |
| `node tests/e2e/remaining-practice.mjs` |18PASS groups,9labs×mouse/touch; `d2-p08-final-remaining-practice.log`, `p08-practice-results.json` |
| `node tests/e2e/practice-isolation.mjs` |19PASS groups final rerun; `d2-p08-regression-practice-isolation.log`, `p08-isolation-results.json` |
| `node tests/e2e/onion-practice.mjs` |5PASS groups/399requests/0unexpected errors; `d2-p08-regression-onion-practice.log` |
| `node tests/e2e/onion.mjs` |PASS existing native2D pilot; `d2-p08-regression-onion.log` |
| `node tests/e2e/photosynthesis.mjs` |PASS2D chart/trials/CO₂/cap/resize/cleanup; `d2-p08-regression-photosynthesis.log` |
| `node tests/e2e/phase02.mjs` |PASS2D germination conditions/day/history/reset/keyboard/touch; `d2-p08-regression-phase02.log` |
| `node tests/e2e/phase04.mjs` |PASS all7expanded2D labs, wrong/conditions/completion/reset/touch320; `d2-p08-regression-phase04.log` |
| `node tests/e2e/lab-modes.mjs` |PASS all9reported checks, lazy/fallback/student protocol mock/zero toggleIO/lifecycle; `d2-p08-regression-lab-modes.log` |
| `node tests/e2e/all-labs-3d.mjs` |PASS10/10preview desktop/mobile/touch/contextloss/cycles/cleanup;1136same-origin requests/0guest attempts/0page-console errors; `d2-p08-preview-rerun.log` |
| `node tests/e2e/interaction-engine.mjs` |PASS actual core,20mount cycles, zeroIO/cleanup; `d2-p08-regression-interaction-engine.log` |
| `node tests/e2e/selection.mjs` |PASS actual raycaster/selection/camera/touch/cancel/cleanup; `d2-p08-regression-selection.log` |
| `node tests/e2e/drag.mjs` |PASS native pointer/touch/second-touch/capture/bounds/route/contextloss; `d2-p08-regression-drag.log` |
| `node tests/e2e/snap.mjs` |PASS5pilot pairs/rejection/rollback/native touch/contextloss; `d2-p08-regression-snap.log` |
| `node tests/e2e/effects.mjs` |PASS animation/reduced motion/assembly/latest-state/teardown; `d2-p08-regression-effects.log` |
| `node tests/e2e/bridge.mjs` |PASS4groups/real2D3Dparity/explicit HTTP mock retry/generation/lifecycle; `d2-p08-regression-bridge.log` |
| `node tests/e2e/vendor3d.mjs` |PASS local vendor exports/WebGL/2D; `d2-p08-regression-vendor3d.log` |
| `node tests/e2e/scene-engine.mjs` |PASS5instances/remounts/concurrent/failures/touch/DPR/dispose; `d2-p08-regression-scene-engine.log` |
| `node tests/e2e/onion-workbench.mjs` |PASS7models/fullview/mobile/touch/recreate/zeroIO/GPU0; `d2-p08-regression-onion-workbench.log` |
| Headless implementation inventory |PASS9IDs/60registry roots/71snap rules; `d2-p08-implementation-inventory.json`; pilot adds7roots/5rules |
| `git diff --check` + strict UTF-8/no BOM/newline/trailing-space and HANDOFF length |PASS |
| Real Atlas transaction/CAS/action_logs/auth/resume/history |DEFERRED / NOT RUN, not certified by mocks |

Full regression comprises18browser scripts with passing final runs. All10 existing2D
workflows and10preview scenes remain functional. New tests cover every actual snap
anchor and forged-ID/score rejection, all domain fixtures including malformed schemas,
root transforms and child observations (sprouts/bubbles/tube color/base bonds/NST/seal),
and reset to original geometry across same-content remounts. No tests removed/skipped
to obtain PASS;40Atlas skips are existing environment guards in the authorized scope.

### Browser / visual QA / observed limitations

Chrome WebGL2; desktop1440×1100, native CDP touch390×1000 and resize320×900.
Guest practice full sequences emit0mutation requests, all interaction state/scores
equal native2D replay and existing local transport. Offline here means the local
Flask/static application with persistence disabled and Atlas credentials scrubbed;
this is not certification of a cached application with the server disconnected.
Normal-motion isolation and existing animation suites also pass; new full guest
completion suite uses reduced motion for deterministic native targeting.

Viewed all18new lab screenshots `p08-{id}-{mouse,touch}.png`, including full2cell
observation models, paired trays/cups/tubes, assembled lung, six DNA pairs, and two
daughter cells. Vietnamese controls wrap without horizontal overflow at320; camera
zoom and keyboard/touch alternatives are available. Screenshots are simulated models.
Physical touch devices, Safari and hosted deployment were not tested.

Two transient30s timeouts occurred in the long final browser chain: last mitosis
asset-failure page awaiting `.sim-workbench` (`d2-p08-final-practice-isolation.log`),
and the first catalog link in preview suite (`d2-p08-regression-all-labs-3d.log`).
Both exact suites passed fresh browser reruns with unchanged timeouts/assertions;
additional request diagnostics were added to isolation. Cause is unconfirmed;
these failed logs are retained. Do not interpret the reruns as proof of root cause.

## Files / ownership / next step

- New product modules:9`*-practice.js` definitions; shared `practice-definition.js`,
  `practice-session.js`, `views/practice-view.js`, `assets/practice-models.js`.
- Updated product: `views/lab-practice-catalog.js` (lazy10labs), `backend/app.py`
  (13exact new local static paths, hosted404), `public/css/styles.css` (practice aspect).
- New tests: `remaining-practice.test.js`, E2E `remaining-practice.mjs`,
  `remaining-practice-helpers.mjs`, `remaining-practice-plans.mjs`, `practice-isolation.mjs`.
- Updated tests: `lab-modes-fixture.mjs` (AbortSignal bookkeeping),
  `onion-practice-fixture.mjs` (optional labID, pilot default unchanged),
  `onion-practice.mjs`/`practice-view.test.js` (expanded registry expectation),
  `test_practice_static.py` (all new local/hosted mappings).
- Docs: P08 inventory/evidence, STATUS/HANDOFF; append scope exception to P07
  contract/evidence while preserving original persistence result.
- Existing user changes preserved, including README/harness and P01–P07 work.
  No reducer, grading, auth/API/DB transaction, dependency or preview factory changes.
  No commit/push/merge/deploy/production writes. Branch stays `feature/3d-lab`.
- Next: user review of P08 offline. P09 NOT READY under its full dependency gate
  (P07 persistence still pending) and was not executed. Local offline preview5069
  remains available; baseline server5068 started for the gate was stopped.
