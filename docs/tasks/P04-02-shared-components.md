# P04-02 — Mở rộng component và Simulation Engine

## Objective
Mở rộng component và Simulation Engine; chỉ Phase 4 mở rộng phòng thí nghiệm theo D24.

## Dependencies
P04-01 DONE. P01-04 Vercel giữ BLOCKED; phạm vi local theo yêu cầu Phase 4, không deploy.

## Context cần đọc
AGENTS.md; workflow/STATUS.md; workflow/HANDOFF.md; specs/03-SIMULATION_CONTRACT; workflow/PHASE04_AUDIT; simulation/common, engine, lab, transports.

## Implementation scope
Bổ sung component thao tác dụng cụ bàn phím/chạm/kéo thả và helper render/feedback; giữ registry/transport/score v1. Không thêm engine hoặc dependency.

## Coding tasks
1. Kiểm tra mã/test dependency và đọc đặc tả đúng nhóm.
2. Triển khai phần trong scope bằng stack hiện tại; bảo toàn 3 lab cũ.
3. Chạy required tests, rà diff/AC và ghi evidence tại checkpoint.

## Acceptance criteria
Component dùng lại được, cleanup; reducer cũ và fixtures không đổi; quy ước module mới và parity được ghi rõ.

## Required tests
Python/JS regression; browser smoke lab cũ và component khi tích hợp P04-03.
Không ghi PASS cho kiểm thử chưa chạy. P04-03–06 nghiệm thu module local; toàn bộ lưu/khôi phục/ACL/Atlas được nghiệm thu bắt buộc tại P04-08 trước khi Phase 4 DONE.

## Handoff
Cập nhật STATUS và thay HANDOFF tối đa khoảng 40 dòng: file đổi, lệnh/kết quả thật, blocker, task tiếp đủ dependency. Đây là checkpoint trong phase được giao; tiếp tục task bắt buộc đủ dependency theo AGENTS.md, không chuyển phase khác.
