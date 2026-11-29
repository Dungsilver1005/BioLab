# P04-01 — Audit hệ thống và thiết kế danh sách thí nghiệm

## Objective
Audit hệ thống và thiết kế danh sách thí nghiệm; chỉ Phase 4 mở rộng phòng thí nghiệm theo D24.

## Dependencies
P03-07 DONE. P01-04 Vercel giữ BLOCKED; phạm vi local theo yêu cầu Phase 4, không deploy.

## Context cần đọc
AGENTS.md; workflow/STATUS.md; workflow/HANDOFF.md; README; specs/03-SIMULATION_CONTRACT, 04-DATABASE B/D, 05-API_CORE B/D; reducers, views, seed, tests hiện tại.

## Implementation scope
Audit 3 lab v1, chọn 7 lab theo nguồn giáo dục; archive LMS; lập roadmap và quyết định phạm vi.

## Coding tasks
1. Kiểm tra mã/test dependency và đọc đặc tả đúng nhóm.
2. Triển khai phần trong scope bằng stack hiện tại; bảo toàn 3 lab cũ.
3. Chạy required tests, rà diff/AC và ghi evidence tại checkpoint.

## Acceptance criteria
Báo cáo audit có 10 ID/khối/chủ đề, nguồn và giới hạn; 8 file task đầy đủ; LMS DEFERRED, bảo toàn thay đổi sẵn có.

## Required tests
Python/JS baseline; kiểm tra link roadmap/task, danh sách và count; kiểm tra git diff.
Không ghi PASS cho kiểm thử chưa chạy. P04-03–06 nghiệm thu module local; toàn bộ lưu/khôi phục/ACL/Atlas được nghiệm thu bắt buộc tại P04-08 trước khi Phase 4 DONE.

## Handoff
Cập nhật STATUS và thay HANDOFF tối đa khoảng 40 dòng: file đổi, lệnh/kết quả thật, blocker, task tiếp đủ dependency. Đây là checkpoint trong phase được giao; tiếp tục task bắt buộc đủ dependency theo AGENTS.md, không chuyển phase khác.
