# P03-05 — API thực hành, action logs và chấm điểm server

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P03-04. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/05-API_CORE.md` — A, D
- `docs/specs/04-DATABASE.md` — B, D
- `docs/specs/03-SIMULATION_CONTRACT.md` — B, C

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`backend/routes/experiment.py, backend/services/grading.py, backend/app.py (registration), backend/repositories/{attempts,action_logs}.py, backend/services/attempts.py, tests/python/test_attempts.py`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Implement start/list/detail/actions theo API. Ownership role student, version lấy server. assignment_id non-null reject trước phase4.
2. MongoDB with_transaction cùng session, CAS last_seq/status/owner, unique attempt_id/seq; Python reduce, insert log + exact response_json và update snapshot/score commit cùng nhau. Replay cùng payload không thêm log, conflict 409, malformed không log; retry transient/unknown commit theo 04-DATABASE D2/D3, callback không side effect ngoài DB.
3. Grade chỉ khi complete; reject client score/state/owner fields. Test rollback (gây lỗi insert/update), replay và competing sequence trên replica set test biolab_test_<run_id>; fake/mock không thay test transaction. API IDs ObjectId string, experiment_id vẫn slug, Date UTC; version lấy từ server, không tin client.

## 5. Acceptance criteria

- [ ] Wrong action logged/rejected count +1, state giữ, completed score 95 nếu một reject; retry không phạt lại.
- [ ] Cross-user/teacher không lấy attempt, no assignment trước phase4, lỗi rollback giữ cả log/state, list pagination.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_attempts.py (unit và integration replica set thật: rollback, hai client cùng/khác payload, commit outcome không rõ, exact replay; thiếu DB thì NOT RUN/chưa DONE)
- python -m pytest
- npm test

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
