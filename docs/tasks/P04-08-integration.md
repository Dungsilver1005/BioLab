# P04-08 — Database integration, regression testing và nghiệm thu

## Objective
Database integration, regression testing và nghiệm thu; chỉ Phase 4 mở rộng phòng thí nghiệm theo D24.

## Dependencies
P04-07 DONE. P01-04 Vercel giữ BLOCKED; phạm vi local theo yêu cầu Phase 4, không deploy.

## Context cần đọc
AGENTS.md; workflow/STATUS.md; workflow/HANDOFF.md; specs/04-DATABASE A/B/D; 05-API_CORE D; 08-QUALITY_DEPLOYMENT; D24/D25; tests/python và tests/e2e.

## Implementation scope
Seed idempotent đúng 10, không đổi _id/version 3 lab cũ; Atlas thật cho 7 lab: save/resume/log/score/replay/owner/reset; toàn bộ regression và Browser E2E.

Gate đầu phát hiện BSON whitelist Phase 3 chỉ có3 lab. Bổ sung migration chủ động `scripts/migrate_phase04_validators.py`: preflight cả attempts/action_logs, chỉ nhận validator Phase 3 hoặc Phase 4 đã biết, thêm strict state/action cho7 lab; giữ nguyên nhánh v1 cũ và toàn bộ document/index. Không tự migration trong app/seed/build. DDL không transaction, có preflight và rerun/no-op cho trường hợp gián đoạn; ghi nghiệp vụ chỉ sau cả hai validator verified.

## Coding tasks
1. Kiểm tra mã/test dependency và đọc đặc tả đúng nhóm.
2. Triển khai phần trong scope bằng stack hiện tại; bảo toàn 3 lab cũ.
3. Chạy required tests, rà diff/AC và ghi evidence tại checkpoint.

## Acceptance criteria
Mọi gate bắt buộc PASS thật, không skip Atlas; users/attempts/logs cũ giữ nguyên; 4 collections, schema mở rộng additive nhưng nhánh v1 cũ không đổi; không production/deploy/commit/push. Thiếu môi trường thì BLOCKED.

## Required tests
Full pytest --atlas-integration; npm test/build:vendor; browser Phase2/Phase 3/Phase 4; seed hai lần và kiểm chứng snapshot/log/transaction/CAS/ACL; diff/UTF-8 review.
Migration thật hai lần + counts/IDs giữ nguyên, BSON valid/invalid7lab và unknown-validator guard. Không nới strict/error hoặc bỏ test để đạt PASS.
Không ghi PASS cho kiểm thử chưa chạy. P04-03–06 nghiệm thu module local; toàn bộ lưu/khôi phục/ACL/Atlas được nghiệm thu bắt buộc tại P04-08 trước khi Phase 4 DONE.

## Handoff
Cập nhật STATUS và thay HANDOFF tối đa khoảng 40 dòng: file đổi, lệnh/kết quả thật, blocker, task tiếp đủ dependency. Đây là checkpoint trong phase được giao; tiếp tục task bắt buộc đủ dependency theo AGENTS.md, không chuyển phase khác.
