# STATUS — tiến độ triển khai

Cập nhật sau mỗi task trong phạm vi được giao; DONE chỉ khi acceptance criteria và test bắt buộc đã xác minh. Không dùng STATUS thay cho kiểm tra mã/test. Không chép lịch sử dài vào đây; Git diff và HANDOFF giữ chi tiết.

Ngoại lệ D21 (user duyệt 2026-11-29): Phase 2 được triển khai/kiểm thử local trong khi hoãn gate Vercel; P01-04 giữ BLOCKED. Ngoại lệ không áp dụng Phase 3 hoặc deployment.

Ngoại lệ D22 (user duyệt 2026-11-29): tiếp tục Phase 3 local khi hoãn riêng gate Vercel P01-04, giữ P01-04 BLOCKED; integration Atlas/transaction thật vẫn bắt buộc. Không deploy/production writes/Phase 4–6/commit/push.

Ngoại lệ D23 (user duyệt 2026-11-29): credential hiện có được dùng trong Phase 3 local; app/seed chỉ biolab_dev, test chỉ biolab_test_p03_20261129, explicit opt-in và guard chặn production/hosted. Phase 3 đã hoàn thành local; dừng trong phạm vi được giao.

| ID | Trạng thái | Phụ thuộc | Ghi chú ngắn |
|---|---|---|---|
| DOC-ARCH-01 | DONE | — | Docs validation PASS; không thực hiện coding/deploy |
| P01-01 | DONE | — | pytest 19 PASS; npm 1 PASS; HTTP/static/private-path smoke PASS |
| P01-02 | DONE | P01-01 | Catalog 19 PASS; regression Python 38 PASS |
| P01-03 | DONE | P01-02 | npm 7 PASS; Python 38 PASS; Chrome desktop/mobile/keyboard smoke PASS |
| P01-04 | BLOCKED | P01-03 | Atlas ping thật + client reuse PASS; probe 21 PASS; chưa có project Vercel theo xác nhận người dùng |
| P02-01 | DONE | P01-03, P01-04 | npm 12 PASS; Python 59 PASS; D21 cho phép Phase 2 local, P01-04 giữ BLOCKED |
| P02-02 | DONE | P02-01 | npm 15 PASS; fixture full expected, determinism/nonmutation, shared runner |
| P02-03 | DONE | P02-02 | npm 15 PASS; Chrome drag/drop + keyboard full path, reset/reopen, 1440/390/320 PASS |
| P02-04 | DONE | P02-03 | npm 19 PASS; 0/70/100, CO2 limit, trial cap/immutability, fixture regression |
| P02-05 | DONE | P02-04 | npm ci/build PASS; npm 20 PASS; Chrome trial/chart/budget/reset/resize/cleanup PASS |
| P02-06 | DONE | P02-05 | npm 25 PASS; fixture 3 thí nghiệm, day/control/one variable/lock/validation |
| P02-07 | DONE | P02-06 | npm 26 PASS; Python 72 PASS; build + suite 4 browser scripts PASS, cả 3 lab keyboard/touch/reset |
| P03-01 | DONE | P02-07, P01-04 | D22/D23 local; Atlas gate 36 PASS; regression Python 107 + JS 26 PASS; dev ping/transaction/ready PASS |
| P03-01a | DONE | P03-01 | Atlas schema 7 PASS; CLI dev/test 2 lần PASS, 4 collections/3 experiments, IDs giữ nguyên; Python 108 + JS 26 PASS |
| P03-01b | DONE | P03-01a | Atlas repos/catalog 29 PASS; Python 115 + JS 26 PASS; owner/CAS/session/unique/DTO verified |
| P03-02 | DONE | P03-01b | Auth Atlas 6 PASS; full Python+Atlas 131 PASS, no skips; CSRF/role/cookie/CLI/race verified |
| P03-03 | DONE | P03-02 | Python onion parity 8 PASS, JS26 PASS; regression125 PASS+14 integration skips; fixtures unchanged |
| P03-04 | DONE | P03-03 | Python parity18 PASS (12 cases/167 actions, đủ3 IDs); JS26 PASS; regression135 PASS |
| P03-05 | DONE | P03-04 | Attempts Atlas12 PASS; full Python+Atlas161 PASS/no skips; JS26 PASS; rollback/concurrency/lost commit verified |
| P03-06 | DONE | P03-05 | JS29 PASS; Python136 PASS + Atlas auth/app38 PASS; Chrome student/teacher/reload/logout/320 PASS |
| P03-07 | DONE | P03-06 | JS34 + full Python/Atlas161 PASS/no skips; auth/Phase2/Phase3 Chrome PASS; dev5021 ready, 4 collections/index/validator verified |
| P04-01 | DONE | P03-07 | Audit/nguồn/roadmap8; baseline Python136 PASS+25SKIP/JS34 PASS |
| P04-02 | DONE | P04-01 | workbench nguồn/đích + feedback tiếng Việt; JS34 PASS, Python baseline136 PASS; browser component tại P04-03 |
| P04-03 | DONE | P04-02 | Hai lab khối6: Python142 PASS+25 Atlas SKIP; JS40 PASS; Chrome drag/keyboard/touch/reset/320 PASS, ảnh đã xem; Atlas gate P04-08 |
| P04-04 | DONE | P04-03 | Lab vận chuyển nước: Python146 PASS+25 Atlas SKIP; JS44 PASS; Chrome keyboard/touch/reset/320 PASS, ảnh đã xem; Atlas gate P04-08 |
| P04-05 | DONE | P04-04 | Hai lab khối8: Python154 PASS+25 Atlas SKIP; JS52 PASS; Chrome wrong/conditions/keyboard/touch/reset/320 PASS; ảnh đã xem; Atlas gate P04-08 |
| P04-06 | DONE | P04-05 | Hai lab khối9: Python160 PASS+25 Atlas SKIP; JS58 PASS; Chrome sources/keyboard/touch/reset/320 PASS; ảnh đã xem; Atlas gate P04-08 |
| P04-07 | DONE | P04-06 | Library10/khối6–9, metadata tách seed, student status UI: Python166 PASS+25 Atlas SKIP; JS60 PASS; library Chrome PASS; Phase2 suite4 PASS; build:vendor PASS |
| P04-08 | DONE | P04-07 | Python+Atlas209 PASS/no skips; JS61 PASS; build/vendor/Chrome guest+auth+Phase3+7 persisted labs PASS; migration/seed dev+test no-op/legacy preserved; preview5036 |
| LMS-P04-01 | DEFERRED | — | Task LMS cũ, archive/lms; không triển khai |
| LMS-P04-02 | DEFERRED | — | Task LMS cũ, archive/lms; không triển khai |
| LMS-P04-03 | DEFERRED | — | Task LMS cũ, archive/lms; không triển khai |
| LMS-P04-04 | DEFERRED | — | Task LMS cũ, archive/lms; không triển khai |
| LMS-P04-05 | DEFERRED | — | Task LMS cũ, archive/lms; không triển khai |
| LMS-P04-06 | DEFERRED | — | Task LMS cũ, archive/lms; không triển khai |
| P05-01 | READY | P04-08 | Đủ dependency; NGOÀI Phase4 đã giao, không triển khai; file task đang bị xóa sẵn, cần rà lại trước phiên sau |
| P05-02 | TODO | P05-01 | — |
| P05-03 | OPTIONAL | P05-02 | — |
| P06-01 | TODO | P05-02 | — |
| P06-02 | TODO | P06-01 | — |
| P06-03 | TODO | P06-02 | — |
| P07-01 | OPTIONAL | P06-03 | — |
| 3D-D1-P01 | DONE | Người dùng giao P01 | [Audit/nhánh/baseline](../tasks/BioLab_3D_Day1_Plan.md#3d-d1-p01--audit-repository-nhánh-git-và-baseline); JS61 PASS/Python169 PASS+40 Atlas SKIP/build+Chrome smoke PASS; [evidence](../tasks/3d-day1/EVIDENCE.md) |
| 3D-D1-P02 | DONE | 3D-D1-P01 | [Vendor Three.js](../tasks/BioLab_3D_Day1_Plan.md#3d-d1-p02--tích-hợp-threejs-và-pipeline-vendor); P02-T01/T02/T03 DONE, AC-01–04 PASS; three0.187.0/MIT/ESM769439B; JS62/Python174+40 Atlas SKIP/Chrome vendor+2D+Chart PASS; [evidence](../tasks/3d-day1/EVIDENCE.md#3d-d1-p02--tích-hợp-threejs-và-pipeline-vendor) |
| 3D-D1-P03 | DONE | 3D-D1-P02 | [Scene Engine](../tasks/BioLab_3D_Day1_Plan.md#3d-d1-p03--xây-dựng-3d-scene-engine); P03-T01/T02/T03 DONE, AC-01–04 PASS; JS68/Python175+40 Atlas SKIP/build+Chrome WebGL2/2D/lifecycle/touch PASS; [evidence](../tasks/3d-day1/EVIDENCE.md#3d-d1-p03--xây-dựng-3d-scene-engine) |
| 3D-D1-P04 | DONE | 3D-D1-P03 | T01/T02/T03/T04 DONE, AC-01–04 PASS; 7 factories/manifest/registry; JS77/Python178+40 Atlas SKIP/build+Chrome vendor/2D/Scene Engine/Workbench PASS; [evidence](../tasks/3d-day1/EVIDENCE.md#3d-d1-p04--thư-viện-dụng-cụ-và-bàn-thực-hành-3d) |
| 3D-D1-P05 | DONE | 3D-D1-P04 | T01/T02/T03/T04 DONE, AC-01–04 PASS; JS83/Python180+40 Atlas SKIP/build+7 browser suites PASS; [evidence](../tasks/3d-day1/EVIDENCE.md#3d-d1-p05--tích-hợp-chế-độ-2d3d-vào-biolab); direct local5055 |
| 3D-D1-P05-T01 | DONE | 3D-D1-P04 | Adapter tại mountLab, UI thật 2D/3D/lazy/camera/1440/390/320/9 lab khác PASS; JS mục tiêu21 PASS |
| 3D-D1-P05-T02 | DONE | 3D-D1-P05-T01 | Guest/student mock giữ mounted state/attempt/pending/retry; rapid/import cancel/route/logout cleanup canvas/RAF/listener/GPU0 PASS |
| 3D-D1-P05-T03 | DONE | 3D-D1-P05-T02 | Import/no WebGL2/renderer/workbench/native context loss PASS; cleanup/state/status Việt/tiếp tục2D/no retry PASS |
| 3D-D1-P05-T04 | DONE | 3D-D1-P05-T03 | Build/JS83/Python180+40 intentionalSKIP/vendor/Chart/2D/Scene/Workbench/integration PASS; network0 toggle/7engine cleanup0/QA ảnh/diff PASS |
| 3D-D1-P05X | DONE | 3D-D1-P05 | [Task](../tasks/3d-day1/3D-D1-P05X.md); T01–T06/AC01–10 PASS; 10lab/20models mới; JS89/Python194+40AtlasSKIP/build/7browser+3expanded2D+10labE2E/20ảnh/diff PASS; local5056 |
| P05X-T01 | DONE | 3D-D1-P05 | Mapping10catalog/seed/inventory/reducers/views trong task; baselineP05 nghiệm thu lại PASS |
| P05X-T02 | DONE | P05X-T01 | Registry nhẹ10slug, lazy đúng1scene; unknown/prototype keys fail closed |
| P05X-T03 | DONE | P05X-T02 | 20factories/manifest/anchors/provenance; finite/isolated resources/biology tests PASS |
| P05X-T04 | DONE | P05X-T03 | 9scenes mới+builder, onion giữ nguyên; camera/reset/recreate/frustum PASS |
| P05X-T05 | DONE | P05X-T04 | Adapter10lab; mounted2D/state/attemptmock/fallback/cancel; initial0Three/0simulation3d;14exactstatic mappings PASS |
| P05X-T06 | DONE | P05X-T05 | Chrome10lab desktop/mobile/touch/contextloss;1067sameoriginrequests/0togglemutation/cleanupGPU0;20ảnh đã xem;[evidence](../tasks/3d-day1/EVIDENCE.md#3d-d1-p05x--expand-3d-preview-to-all-experiments) |
| 3D-D1-P06 | READY | 3D-D1-P05X | [Regression/bàn giao](../tasks/BioLab_3D_Day1_Plan.md#3d-d1-p06--kiểm-thử-tổng-hợp-và-bàn-giao-ngày-1); đủ dependency, phạm vi10lab; chưa được giao/chưa thực hiện |
| 3D-D2-P01 | DONE | Day1 scene/assets/P05X DONE | T01–T05/4AC PASS; JS104/Python194+40AtlasSKIP/build/Chrome harness+lab-modes+10lab; [evidence](../tasks/3d-phase2/EVIDENCE.md) |
| D2-P01-T01 | DONE | 3D-D1-P05X | Audit mã/API/inventory10lab + initialState/scene factories verified; [evidence](../tasks/3d-phase2/EVIDENCE.md) |
| D2-P01-T02 | DONE | D2-P01-T01 | Contract v1 + core/API/registry; 4 targeted tests PASS |
| D2-P01-T03 | DONE | D2-P01-T02 | 15 core tests PASS,40 remount cycles, canvas lock/controls/listeners verified |
| D2-P01-T04 | DONE | D2-P01-T03 | Chrome WebGL2 harness PASS,20cycles/route cleanup/zero IO; production không đổi |
| D2-P01-T05 | DONE | D2-P01-T04 | JS104/Python194 PASS+40 Atlas SKIP; build/harness/lab-modes/10lab/diff/UTF8 PASS |
| 3D-D2-P02 | DONE | 3D-D2-P01 | T01–T05/4AC PASS;JS121/Python194+40AtlasSKIP/build/Chrome selection+lab-modes+10lab; [evidence](../tasks/3d-phase2/P02_EVIDENCE.md) |
| D2-P02-T01 | DONE | 3D-D2-P01 | Mapping/occlusion/camera/rect verified;15P01 tests PASS |
| D2-P02-T02 | DONE | D2-P02-T01 | Real Raycaster/NDC/child mapping/occlusion;6picker tests PASS |
| D2-P02-T03 | DONE | D2-P02-T02 | 7selection tests PASS; P01 core dùng lại,click/touch/orbit/cancel/40remount cycles/contextloss |
| D2-P02-T04 | DONE | D2-P02-T03 | Box3Helpers riêng/cursor/metadata labels;4feedback tests PASS,borrowed materials giữ nguyên |
| D2-P02-T05 | DONE | D2-P02-T04 | 17P02tests+104baseline PASS;Python194+40AtlasSKIP/build/3browser suites/QA2ảnh/diffUTF8 |
| 3D-D2-P03 | DONE | 3D-D2-P01,3D-D2-P02 | T01–T05/4AC PASS;JS134/Python194+40AtlasSKIP/build/Chrome drag+P02selection+lab-modes+10lab; [evidence](../tasks/3d-phase2/P03_EVIDENCE.md) |
| D2-P03-T01 | DONE | 3D-D2-P01,3D-D2-P02 | 32baseline tests PASS; actual ID/pivot/bench/policy/world-local mapping verified |
| D2-P03-T02 | DONE | D2-P03-T01 | Motion5 +controller8tests PASS; world/local/offset/footprint/threshold/capture/controls verified |
| D2-P03-T03 | DONE | D2-P03-T02 | Frozen candidate/rollback/single drop/cancel/late events;3targeted groups PASS |
| D2-P03-T04 | DONE | D2-P03-T03 | Chrome native mouse/touch7groups PASS: movable/fixed/camera/resize/outside/cancel/remount/route/contextloss |
| D2-P03-T05 | DONE | D2-P03-T04 | JS134/Python194+40AtlasSKIP/build/4browser suites/QA2ảnh/diffUTF8; lab-modes full rerun PASS sau1timeout |
| 3D-D2-P04 | DONE | 3D-D2-P03 | T01–T05/4AC PASS;5pairs/world resolver/provisional hooks;JS148/Python194+40AtlasSKIP/build/6browser suites/QA3ảnh; [evidence](../tasks/3d-phase2/P04_EVIDENCE.md) |
| D2-P04-T01 | DONE | 3D-D2-P03 |45baseline tests PASS;7models/5pairs/source-contact/anchors/slots/world-local audit;mapping trong contract |
| D2-P04-T02 | DONE | D2-P04-T01 | Resolver world distance/priority+distance+ID/live anchors/exact local TRS;geometry tests PASS |
| D2-P04-T03 | DONE | D2-P04-T02 | Preview/provisional/frozen intent/authoritative commit/rollback/refresh;rejection/stale token/external state/lifecycle PASS |
| D2-P04-T04 | DONE | D2-P04-T03 |14JS groups+Chrome5groups;5native mouse pairs+touch/disabled/occupied/target move/remount/route/contextloss/zero IO PASS |
| D2-P04-T05 | DONE | D2-P04-T04 |JS148/Python194+40AtlasSKIP/build/6browser suites/QA3ảnh/diffUTF8 PASS;contract/evidence/handoff |
| 3D-D2-P05 | DONE | 3D-D2-P04 | T01–T05/4AC PASS;effects/state sync/generation/reduced-motion;JS163/Python194+40AtlasSKIP/build/7browser suites/QA3ảnh; [evidence](../tasks/3d-phase2/P05_EVIDENCE.md) |
| D2-P05-T01 | DONE | 3D-D2-P04 |59dependency tests PASS;flow2D/7models/5pairs/snapshot/objective/focus/observe audit;mapping trong contract |
| D2-P05-T02 | DONE | D2-P05-T01 | Generic effects play/cancel/sync/update/dispose;render loop reuse/lease/resource ownership/result feedback |
| D2-P05-T03 | DONE | D2-P05-T02 |5pilot effects +state-derived sample/water/cover/slide assembly;mount/resume/reset no replay;fixture only |
| D2-P05-T04 | DONE | D2-P05-T03 | Latest wins/dedup/generation/reduced-motion;10mode cycles/20unit fresh mounts/route/contextloss/zero IO PASS |
| D2-P05-T05 | DONE | D2-P05-T04 |15targeted/JS163/Python194+40AtlasSKIP/build/7browser suites/QA3ảnh/diffUTF8 PASS;contract/evidence/handoff |
| 3D-D2-P06 | DONE | 3D-D2-P01,3D-D2-P02,3D-D2-P03,3D-D2-P04,3D-D2-P05 | T01–T05/4AC PASS;shared controller/bridge/session;JS175/Python194+40AtlasSKIP/build/8browser suites/QA3ảnh;Atlas NOT RUN thiếu test env; [evidence](../tasks/3d-phase2/P06_EVIDENCE.md) |
| D2-P06-T01 | DONE | 3D-D2-P05 |29snap/effects tests PASS;guestJS/studentHTTP→Python/transaction/CAS/log/score audit;mapping/errors trong contract |
| D2-P06-T02 | DONE | D2-P06-T01 | Exact intent allowlist→existing dispatch;defer/reservation/genuine snap/double+stale gates;không endpoint/transport mới |
| D2-P06-T03 | DONE | D2-P06-T02 | Snapshot-derived snap commit/rollback/P05sync;retry/409/fatal/auth/stale/visualfault PASS |
| D2-P06-T04 | DONE | D2-P06-T03 | Cùng controller/attempt qua mode/request/resume/reset;18session listeners→0/controller destroy/contextloss PASS |
| D2-P06-T05 | DONE | D2-P06-T04 |12targeted/JS175/Python194+40AtlasSKIP/build/8browser suites/QA3ảnh/diffUTF8 PASS;Atlas thật NOT RUN thiếu env theo task |
| 3D-D2-P07 | BLOCKED | 3D-D2-P01,3D-D2-P02,3D-D2-P03,3D-D2-P04,3D-D2-P05,3D-D2-P06 | Public pilot/shared controller/native drag+scope;JS182/Python230+40AtlasSKIP/build/browser offline PASS;người dùng chọn offline,gate persistence thật NOT RUN; [evidence](../tasks/3d-phase2/P07_EVIDENCE.md) |
| D2-P07-T01 | DONE | 3D-D2-P06 |18dependency tests PASS;catalog positions1–6/reducer step0–5/5pairs+focus/objective/observe mapping thật trong contract |
| D2-P07-T02 | DONE | D2-P07-T01 |7models/anchors/P01–P06 reused;5native mouse+touch snaps/effects;wrong geometry0action/wrong order rejected;controls reducer thật |
| D2-P07-T03 | DONE | D2-P07-T02 |Pilot-only lazy practice/preview/2D cùng controller;feedback/scope/camera/reset/fallback/route cleanup;18exact static local200/hosted404 |
| D2-P07-T04 | BLOCKED | D2-P07-T03 |Guest95/100/full2Dparity/mobile/contextloss PASS;student retry/resume/history protocol mock PASS;real auth/Atlas persistence NOT RUN theo lựa chọn offline |
| D2-P07-T05 | DONE | D2-P07-T03 |Adapter mẫu/mapping/ownership/fixtures/checklist/gate documented;independent docs done,không thay gateT04/P07; [contract](../tasks/3d-phase2/P07_PILOT_CONTRACT.md) |
| P07_OFFLINE_ACCEPTANCE | DONE | User scope offline 2026-12-05 | Pilot browser5groups/399requests/0errors; shared JS46PASS; không chứng nhận persistence |
| P07_ATLAS_PERSISTENCE | DEFERRED | User scope offline 2026-12-05 | NOT RUN; không bật Atlas; P07/T04 tổng thể vẫn BLOCKED |
| 3D-D2-P08 | DONE | P07_OFFLINE_ACCEPTANCE | User duyệt scope offline;10/10practice;JS191/Python256+40AtlasSKIP/build/18browser scripts final PASS; Atlas DEFERRED/P07 tổng thể BLOCKED; [evidence](../tasks/3d-phase2/P08_EVIDENCE.md) |
| D2-P08-T01 | DONE | Audit độc lập, chưa mở gate triển khai |10ID/version1/catalog+seedbuilder+offlineAPI/2D+preview/model/anchors verified;matrix/L01–L09/order;JS23+15+29PASS/Python68+1AtlasSKIP |
| D2-P08-T02 | DONE | D2-P08-T01,P07_OFFLINE_ACCEPTANCE | Shared definition/session/view; L01 actual session+native mouse/touch parity/reset/lifecycle PASS |
| D2-P08-T03 | DONE | D2-P08-T02 | L01–L09 DONE offline;9session/18native browser groups PASS;10/10 gồm pilot; Atlas DEFERRED |
| D2-P08-T04 | DONE | D2-P08-T03 | Registry10lab; browser19groups isolation/back-forward/camera/exactretry mock/contextloss/assetfailure/cleanup PASS |
| D2-P08-T05 | DONE | D2-P08-T04 | JS191/Python256+40AtlasSKIP/build/18browser scripts final PASS;2initial timeouts/rerun documented; QA18ảnh/diff/UTF8PASS |
| 3D-D2-P09 | TODO | 3D-D2-P07,3D-D2-P08 | NOT READY: P08 offlineDONE nhưng P07 persistence còn DEFERRED/BLOCKED; chưa thực hiệnP09 |
| HARNESS-AUTO-01 | DONE | Người dùng giao riêng | Harness PowerShell/Python stdlib; schema/state/lock/log/handoff + independent replay/read-only review; mock46 PASS/0SKIP, PowerShell dry-run9task PASS; không chạy P04–P09; [hướng dẫn](../../scripts/task-harness/README.md) |
| PROD3D-P01 | BLOCKED | User task FIX PRODUCTION 3D LOADING ERRORS | Root cause vendor ignore/untracked + thiếu buildCommand; localHTTP200/ESM PASS; Vercel Preview build2b2949e SUCCESS nhưng SSO chặn runtime probe; Production vẫnThree404 |
| PROD3D-P02 | DONE | User task | SVG specimen + canvas dùng CSS class; CSP giữ nguyên; Chrome10lab strict CSP/0violation PASS |
| PROD3D-P03 | DONE | User task | Import/runtime/dispose diagnostics Error/message/stack/cause; undefined/null rejection tests PASS; 193JS PASS |
| PROD3D-P04 | BLOCKED | PROD3D-P01/P02/P03 | Local193JS/257Python+40AtlasSKIP/19browserPASS;10/10 real WebGL/reset/resume/dispose; cloudPreview buildSUCCESS nhưng SSO chặn render probe, chưa merge/deployProduction; [evidence](../tasks/production-3d-loading-EVIDENCE.md) |
| PROD3D-P05 | DONE | User task | fix/3d-production-loading đã commit/push; code2b2949e, remote SHA verified; không merge main/deploy thủ công/đổi Atlas hoặc env |
| VENDORFIX-T01 | DONE | User FIX THREE.JS VENDOR BUILD | Script hiện có đã bundle Three0.187.0+OrbitControls/shared core và license, giữ Chart; không cần sửa source; fresh-output build/import PASS |
| VENDORFIX-T02 | DONE | VENDORFIX-T01 | npm ci --include=dev/build PASS; exact2exports/revision187/license PASS; JS193 PASS/0FAIL/0SKIP; diff-check PASS; [evidence](../tasks/vendor-build-verification.md) |
| VENDORFIX-T03 | DONE | VENDORFIX-T02 | Scene import giữ nguyên/đúng; Chrome vendor+10/10lab realWebGL/mode2D+photosynthesis2D PASS; Python static58 PASS; không deploy/commit/push; hosted gate cũ giữ nguyên |
| HOME-VIDEO-01 | DONE (local) | User request 2026-12-08, E:/SmartBio | Centered YouTube 4LQPBjPSjUo between hero/library; responsive16:9/fullscreen; CSP allowlist; JS193 PASS; Chrome1440/390/320/layout/routes/CSP PASS; no deploy; actual media playback not confirmed |

D24/D25 (2026-11-29): Phase4 local được giao; LMS cũ DEFERRED. Ngoại lệ D23 mở rộng Phase4 đúng DB test cũ, không production/hosted/deploy. P01-04 giữ BLOCKED.
