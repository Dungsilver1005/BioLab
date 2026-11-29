# P07-01 — Đặc tả chi tiết Mendel và chia task mở rộng

**Tùy chọn — cần người dùng phê duyệt riêng.**

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P06-03. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/experiments/GENETICS.md` — toàn bộ
- `docs/specs/03-SIMULATION_CONTRACT.md` — A, D
- `docs/specs/02-ARCHITECTURE.md` — C
- `docs/specs/04-DATABASE.md` — B versioning

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`docs/specs/experiments/GENETICS.md, docs/tasks/ (chỉ tạo các task mới được duyệt), docs/workflow/ROADMAP.md, docs/workflow/DECISIONS.md, docs/workflow/STATUS.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Chỉ khi user duyệt mở rộng, chốt state/action/fixtures cho Punnett một cặp tính trạng, data model/version và seed/schema MongoDB tương thích.
2. Chia riêng reducer JS, view, Python parity, catalog/DB/quiz/integration tests; dependency rõ, mỗi task độc lập.
3. Chưa viết code genetics trong task planning; không thay contract v1 của 3 MVP.

## 5. Acceptance criteria

- [ ] Có spec Mendel rõ tỉ lệ kỳ vọng, test Aa×Aa/AA×aa; roadmap và task nhỏ, không phá dữ liệu cũ.
- [ ] Không tự triển khai phase 07 hoặc thêm scope chưa duyệt.

## 6. Kiểm thử phải chạy

- Rà links/dependencies, consistency với contract và schema/index MongoDB; không có runtime test cho planning.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
