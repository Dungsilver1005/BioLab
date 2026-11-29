# P01-03 — Giao diện trang chủ, thư viện, lab shell

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P01-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — B FR-01/02, C/D
- `docs/specs/02-ARCHITECTURE.md` — A, C, D
- `docs/specs/05-API_CORE.md` — B

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/index.html, public/css/styles.css, public/js/{app,router,catalog,api,lab}.js, tests/js/ liên quan, tests/e2e/phase01.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo app shell tiếng Việt, hash router, nav trang chủ/thư viện/lab; fetch catalog API, lọc theo lớp/tìm tên, render detail.
2. Lab shell có vùng dụng cụ, mô phỏng, hướng dẫn, tiến độ/feedback; registry chưa có simulator thì hiển thị đang phát triển, không giả lập thành công. Tách api.js dùng same-origin.
3. Responsive, empty/error/loading, label và keyboard focus; không đăng nhập, không AI, không fake data.

## 5. Acceptance criteria

- [ ] Đi tới /#/experiments, chọn mỗi lab và quay lại; 3 cards, lọc và lỗi ID xử lý được.
- [ ] Không có nội dung UI khẳng định thí nghiệm đã chạy; checklist smoke ghi kết quả thật.

## 6. Kiểm thử phải chạy

- npm test
- python -m pytest
- Browser smoke desktop + viewport nhỏ; kiểm tra keyboard và console.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
