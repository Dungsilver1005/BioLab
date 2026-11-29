# mendel-monohybrid — Mở rộng tùy chọn, chưa thuộc MVP

Khối 9 dự kiến, version dự kiến 1. Mục tiêu: lập bảng Punnett của một cặp allele A/a theo giả định phân li Mendel, trội hoàn toàn, một gene autosomal, không liên kết/đột biến/chọn lọc. Kết quả là tỷ lệ xác suất kỳ vọng, không bảo đảm tỷ lệ mẫu nhỏ thực tế.

Đề xuất lựa chọn hai kiểu gen AA/Aa/aa, sinh giao tử (AA: A,A; Aa: A,a; aa: a,a), lập 4 ô, chuẩn hóa aA thành Aa, đếm kiểu gen AA/Aa/aa và kiểu hình trội/lặn. Aa×Aa => 1:2:1 kiểu gen, 3:1 kiểu hình; AA×aa => toàn Aa. Không mở rộng hai cặp tính trạng.

Chỉ khi người dùng duyệt P07-01 mới chốt state/action/version cụ thể và bổ sung catalog, JS/Python, fixtures, MongoDB seed/schema/index, UI, quiz. Không tạo module genetics rỗng trong các task trước. Nếu cần tách thành nhiều phiên, thiết kế contract trước, rồi tasks reducer/fixture, UI và backend/seed riêng.
