# P05-02 — Trợ lý rule-based theo ngữ cảnh

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P05-01. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/07-EXTENSIONS.md` — B
- `docs/specs/05-API_CORE.md` — A, C, D — quyền
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — FR-13

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/routes/ai.py, backend/repositories/attempts.py (read scope), backend/services/ai_service.py, backend/app.py (registration), public/js/assistant.js, public/js/lab.js, public/css/styles.css, tests/python/test_assistant.py, tests/js/ liên quan`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. POST hint theo attempt owner + topic enum, lấy state server; xây hint ngắn cho ba thí nghiệm, mọi trạng thái có fallback. Không đọc quiz keys/report.
2. UI nút gợi ý 3 topic trong lab student; guest dùng hướng dẫn tĩnh, hiển thị source, pending/error. Không thêm chat tự do hoặc log prompt.
3. Test authorization, invalid topic, completed/active, no state/score changes, no external network.

## 5. Acceptance criteria

- [ ] Hint liên quan trạng thái hiện tại, không làm hộ action/điểm; teacher/other student không dùng attempt của người khác.
- [ ] Không cần API key, không external call; đầy đủ 3 experiment.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_assistant.py
- python -m pytest
- npm test
- Browser smoke hint trong lab.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
