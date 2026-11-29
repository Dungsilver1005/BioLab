# P05-03 — LLM API có kiểm soát (tùy chọn)

**Tùy chọn — cần người dùng phê duyệt riêng.**

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P05-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/07-EXTENSIONS.md` — B, C
- `docs/specs/08-QUALITY_DEPLOYMENT.md` — B — privacy

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/services/ai_service.py, backend/routes/ai.py (nếu cần), requirements.txt (chỉ provider được duyệt), .env.example, tests/python/test_assistant*.py, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Gate: chỉ làm khi user duyệt provider/cost/privacy. Nếu chưa, giữ OPTIONAL và dừng, không tạo SDK/key. Thiết kế adapter injectable, default disabled.
2. Whitelist context phi cá nhân, ground bằng rule hint; timeout dưới Vercel function budget/length/quota chia sẻ đã được duyệt, fallback rule-based; không free text, không ghi raw prompt. Test fake provider, tuyệt đối không gọi live API khi chưa được yêu cầu.
3. Ghi LLM_API_KEY server-side trong Vercel Environment Variables, BIOLAB_LLM_ENABLED=false và cách tắt, limitation của AI cho đối tượng THCS; giữ rule-based luôn hoạt động.

## 5. Acceptance criteria

- [ ] Disabled không gọi provider; enabled fake success source=llm; timeout/failure fallback; payload không id/tên/lớp/log/report/secret.
- [ ] Không thay đổi scoring/API shape; privacy/cost approval và tests được ghi.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_assistant.py
- python -m pytest

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
