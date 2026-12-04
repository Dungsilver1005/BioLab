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

D24/D25 (2026-11-29): Phase4 local được giao; LMS cũ DEFERRED. Ngoại lệ D23 mở rộng Phase4 đúng DB test cũ, không production/hosted/deploy. P01-04 giữ BLOCKED.
