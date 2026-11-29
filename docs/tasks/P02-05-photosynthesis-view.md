# P02-05 — UI quang hợp và Chart.js

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P02-04. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/experiments/PHOTOSYNTHESIS.md` — B, C
- `docs/specs/02-ARCHITECTURE.md` — C, D
- `docs/specs/03-SIMULATION_CONTRACT.md` — B

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/views/photosynthesis-view.js, public/js/lab.js, public/css/styles.css, package.json, package-lock.json, scripts/build-vendor.mjs, public/assets/images/, tests/js/ liên quan, tests/e2e/photosynthesis.md, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Cài Chart.js + esbuild qua npm, pin lockfile, script build vendor local (không CDN), bundle Chart.js auto/exports cần thiết; ghi cách npm ci/build. Không bundle app.
2. Dựng bình nước/đèn SVG, điều khiển 5 mức ánh sáng/CO2, run trial, finish, feedback và nhãn index minh họa. Bọt khí dựa last trial; Canvas/CSS animation có cleanup.
3. Chart scatter x=light, y=rate_index, series CO2 và bảng accessible; cảnh báo trial budget; cập nhật chart từ trials, destroy on route exit.

## 5. Acceptance criteria

- [ ] Chọn level không tự thêm điểm; thử 0,50,100 cùng CO2 rồi hoàn thành, chart/bảng đúng 3 trials; sai điều kiện được báo.
- [ ] Không cần CDN; reduced motion; npm ci/build và smoke đã chạy.

## 6. Kiểm thử phải chạy

- npm ci
- npm run build:vendor
- npm test
- Browser smoke: trial chart, restart, resize và rời route.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
