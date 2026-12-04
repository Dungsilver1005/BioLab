# P08 — Inventory và triển khai offline

Ngày 2026-12-05 (Asia/Bangkok), branch `feature/3d-lab`.
Chỉ P08 được giao. Yêu cầu mới duyệt rõ scope offline; không thực hiện P09.

## Trạng thái hiện hành

`P07_OFFLINE_ACCEPTANCE` PASS: pilot browser chạy lại5groups/399requests/0errors,
shared46unit tests PASS. Guest dùng local transport/reducer, không phụ thuộc Atlas.
`P07_ATLAS_PERSISTENCE` DEFERRED/NOT RUN; P07/T04 tổng thể vẫn BLOCKED.
Đây là ngoại lệ scope do user duyệt, không sửa API/score hay chứng nhận persistence.

| Subtask | Lab ID | Practice / bằng chứng | Trạng thái offline |
|---|---|---|---|
| Pilot | onion-epidermis | Existing native workflow, gate rerun PASS | DONE |
| L01 | protist-observation | protist-practice; unit/session + mouse/touch full2Dparity95/happy100/reset/modes/cleanup PASS | DONE |
| L02 | cell-comparison | cell-comparison-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L03 | photosynthesis-light | photosynthesis-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L04 | seed-germination | germination-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L05 | stem-water-transport | water-transport-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L06 | starch-digestion | digestion-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L07 | lung-ventilation | ventilation-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L08 | dna-complement | dna-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |
| L09 | mitosis-model | mitosis-practice; session+mouse/touch full2Dparity/reset/modes/cleanup PASS | DONE |

Hiện **10/10 workflow** được xác minh offline, gồm **9/9 lab mới**.
T01–T05 DONE trong scope offline. Mapping/checkpoint/test thật:
[P08_EVIDENCE.md](P08_EVIDENCE.md).

## Ma trận implementation

`models` là số root trong registry, không tính mesh/sprite/overlay con.
`steps` là catalog positions; `actions` là số type trong validator, không phải
số thao tác để hoàn thành. `pairs` là geometry rules, không quyết định eligibility.
Mọi adapter dùng `practice-definition/session` và bridge P06; pilot giữ nguyên.

| ID / title | Preview | Practice models / pairs | Steps / actions | Anchors nghiệp vụ | Adapter / visual sync | Tests offline |
|---|---|---|---|---|---|---|
| onion-epidermis — Quan sát tế bào biểu bì hành | onion-workbench |7 /5 |6 /4 |sample/tip/stage |onion-action-adapter/session/effects/view cũ |pilot unit+native browser PASS |
| protist-observation — Quan sát nguyên sinh vật |protist-scene |6 /7 |7 /5 |sample/stage/tip;2stage approaches |protist-practice;sample/cover/mount/scope/observed |session fixtures+native mouse/touch/parity/reset PASS |
| cell-comparison — So sánh tế bào thực vật và động vật |cell-comparison-scene |6 /7 |7 /5 |sample/stage/tip;2stage approaches |cell-comparison-practice;leaf/animal/scope/observed |session fixtures+native mouse/touch/parity/reset PASS |
| photosynthesis-light — Ảnh hưởng ánh sáng đến quang hợp |photosynthesis-scene |6 /5 |4 /4 |light_0/25/50/75/100 |photosynthesis-practice;lamp/CO₂/trials/bubbles/Chart |session fixtures+native mouse/touch/parity/reset PASS |
| seed-germination — Điều kiện nảy mầm |germination-scene |5 /2 |5 /4 |dropper.tip→tray.water |germination-practice;10sprouts mỗi khay/history/day |session fixtures+native mouse/touch/parity/reset PASS |
| stem-water-transport — Vận chuyển nước trong thân cây |water-transport-scene |9 /8 |5 /4 |cup.mouth/cut/dropper.tip |water-transport-practice;stem/dye/elapsed/xylem/sections |session fixtures+native mouse/touch/parity/reset PASS |
| starch-digestion — Mô phỏng tiêu hóa tinh bột |digestion-scene |7 /8 |6 /4 |bottle.dispense/tube.mouth |digestion-practice;starch/temperature/incubated/color |session fixtures+native mouse/touch/parity/reset PASS |
| lung-ventilation — Mô hình thông khí ở phổi |ventilation-scene |4 /5 |5 /4 |tube/balloons/membrane/diaphragm_down/up |ventilation-practice;parts/seal/diaphragm/air |session fixtures+native mouse/touch/AIR_LEAK/parity/reset PASS |
| dna-complement — Ghép DNA theo nguyên tắc bổ sung |dna-scene |5 /24 |5 /2 |position_1…6/base.surface |dna-practice;pairs/null/2–3bonds |session fixtures+native mouse/touch/parity/reset PASS |
| mitosis-model — Mô hình nguyên phân |mitosis-scene |12 /5 |5 /4 |equator_1…4/cell |mitosis-practice;single/double/align/spindle/poles/daughters |session fixtures+native mouse/touch/parity/reset PASS |

## Model và interaction mapping

- Specimen labs: microscope, slide, coverslip, water và đúng2mẫu. Không thêm bước
  nhỏ nước: water→slide bị WRONG_SAMPLE theo reducer. Cả2mẫu40× rồi finish.
- Quang hợp: water-vessel/aquatic-plant/light-source/co2-control/trial-record giữ
  asset Day1; thêm light-scale dùng record-board. Đèn kéo vào từng mức; CO₂/record
  dùng controls2D; finish cần trial0/50/100 vớiCO₂100, cap10.
- Nảy mầm: control/test-tray, water-dropper, conditions, day-record. Mỗi khay10hạt,
  thay fixed sprouts bằng20sprout groups theo history, không tính mô hình tăng trưởng mới.
- Vận chuyển nước:2cup/2celery/2section, dye-red/blue, scissors. Hai cành rời ban đầu,
  dropper→mouth, scissors→cut; sections chỉ hiện sau observed, chờ elapsed2.
- Tiêu hóa: incubator,2tubes,4reagents; mouth/dispense thật, iodine sauủ, màu theo
  tube.color. Controlwater/testamylase và điều kiện nhiệt giữ nguyên.
- Thông khí: tách Day1 model thành chamber +3part roots bằng extractPart; giữ cùng
  tài nguyên thuộc scene. Tay nắm màng lộ ra ngoài; down/up drag→action thật.
  AIR_LEAK accepted; chỉ kín mới ghi observed directions.
- DNA: helix chưa có complementary bases ban đầu;4token sources dùng lại,
  6slot lấy từ geometry Day1. Confirmed pairs làm hiện base/bonds, sai bị WRONG_BASE.
- Nguyên phân: mẹ/2con Day1,4NST nguồn,4sister projection và spindle tự tạo.
  duplicate→align4+spindle→separate→divide;2n=4, mỗi con4NST đơn, không phải NST người.
- Tài nguyên mới tự tạo bằng primitives; provenance trong factory. Không thêm
  network image, dependency, API endpoint, reducer, scoring hoặc DB.

## Nguồn kiểm chứng và phạm vi test

Catalog `data/experiments.json`, seed builder `catalog_documents`, offlineAPI,
2D `simulatorRegistry`, JS/Python reducers và29shared fixtures/533action entries
đối chiếu10canonical IDs/version1. Không seed/ghi DB. Preview Day1 giữ riêng.
Các adapter dùng lại controls/observation2D, tất cả dispatch qua cùng controller;
test browser dùng native pointer/CDP touch trên UI thật, không dispatch thay UI.

T01–T05 DONE offline. Mỗi lab mới có mouse1440/touch390/320,
wrong+happy95/clean100, toàn bộ snapshot parity với reference và sequence2D thật,
mode switching/reset/route cleanup/0unexpected errors/0guest mutations.
T04 còn có9lab retry protocol mock/pending modes/one-log/contextloss/asset fallback
và sequential route/back-forward isolation. Mock không chứng nhận Atlas.
Final regression: JS191PASS, Python256PASS+40AtlasSKIP, buildPASS,18browser scripts
có final runs PASS. Hai timeout browser ban đầu được giữ log và ghi rõ trong evidence.

Raw artifacts ignored: `test-results/d2-p08-*.log`, `p08-practice-results.json`,
`p08-isolation-results.json`, `p08-{id}-{mouse,touch}.png`.
P07 tổng thể vẫn BLOCKED persistence; P09 không chạy, chưa READY.
