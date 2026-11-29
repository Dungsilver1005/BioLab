# P02-07 — UI nảy mầm và nghiệm thu 3 lab local

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P02-06. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/experiments/GERMINATION.md` — B, C
- `docs/specs/03-SIMULATION_CONTRACT.md` — B
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-02–05
- `docs/specs/08-QUALITY_DEPLOYMENT.md` — A — smoke

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/views/germination-view.js, public/js/lab.js, public/css/styles.css, public/assets/images/, tests/js/ liên quan, tests/e2e/phase02.md, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Dựng hai khay 10 hạt, cấu hình nước/oxy/nhiệt độ, start, advance, finish; show history, lock controls, label số liệu giả lập. Chart line tùy nếu không mở rộng scope.
2. Kết nối registry, đảm bảo 3 experiment catalog đều có lab chạy thật. Guest reset không lưu server; tránh duplicate chart/animation khi đổi route.
3. Phase gate: kiểm tra tất cả 3 lab từ trang chủ, wrong/correct, reset, keyboard/chạm; ghi kết quả và vấn đề thực tế.

## 5. Acceptance criteria

- [ ] Đi đủ 5 ngày và hoàn thành; sai control/test hiện feedback; bảng đúng fixtures.
- [ ] Mọi fixture/test pass và browser smoke 3 lab; README nêu guest-only, không hứa persistence.

## 6. Kiểm thử phải chạy

- npm run build:vendor
- npm test
- python -m pytest
- Browser smoke cả 3 experiment theo checklist.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
