# P04-07 — Experiment Library và bộ lọc theo khối lớp

## Objective
Experiment Library và bộ lọc theo khối lớp; chỉ Phase 4 mở rộng phòng thí nghiệm theo D24.

## Dependencies
P04-06 DONE. P01-04 Vercel giữ BLOCKED; phạm vi local theo yêu cầu Phase 4, không deploy.

## Context cần đọc
AGENTS.md; workflow/STATUS.md; workflow/HANDOFF.md; specs/05-API_CORE B và bổ sung Phase 4; catalog/app/student; data catalog và nội dung bổ sung.

## Implementation scope
Thẻ 10 lab: hình riêng, chủ đề/khối/độ khó/thời lượng/nút bắt đầu; bộ lọc 6–9; trạng thái riêng của student nếu có. Bổ sung metadata công khai không đổi seed cũ.

## Coding tasks
1. Kiểm tra mã/test dependency và đọc đặc tả đúng nhóm.
2. Triển khai phần trong scope bằng stack hiện tại; bảo toàn 3 lab cũ.
3. Chạy required tests, rà diff/AC và ghi evidence tại checkpoint.

## Acceptance criteria
Đúng 10 lab, phân bố 3/3/2/2; tìm tiếng Việt/không dấu, lọc/reset/empty; không state giả khi history lỗi; guest không gọi attempt API; UI responsive.

## Required tests
JS/Python catalog/projection/escape/security/regression; Browser library desktop/mobile/keyboard và student status. Atlas catalog gate P04-08.
Không ghi PASS cho kiểm thử chưa chạy. P04-03–06 nghiệm thu module local; toàn bộ lưu/khôi phục/ACL/Atlas được nghiệm thu bắt buộc tại P04-08 trước khi Phase 4 DONE.

## Handoff
Cập nhật STATUS và thay HANDOFF tối đa khoảng 40 dòng: file đổi, lệnh/kết quả thật, blocker, task tiếp đủ dependency. Đây là checkpoint trong phase được giao; tiếp tục task bắt buộc đủ dependency theo AGENTS.md, không chuyển phase khác.
