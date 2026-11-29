# photosynthesis-light — Ảnh hưởng ánh sáng đến quang hợp

Version 1, khối 7 dự kiến. Mục tiêu: thay đổi biến độc lập, giữ điều kiện khác ổn định, quan sát xu hướng và yếu tố giới hạn. Dùng cây thủy sinh minh họa giải phóng oxy; bọt khí tượng trưng, không suy ra tốc độ thực nghiệm hay nồng độ khí tuyệt đối.

## A. State và luật

Initial `data`: `{"light":50,"co2":100,"trials":[]}`. Cả hai là mức tương đối trong enum integer [0,25,50,75,100], không phải lux/ppm. Bảng minh họa index: 0→0, 25→40, 50→70, 75→90, 100→100. `rate_index = min(table[light],table[co2])`; visual bubble count `floor(rate_index/10)` chỉ do view dùng, không là phép đo. Nhiệt độ giữ cố định trong mô hình; không mô phỏng hô hấp hoặc giới hạn khác.

| Action | params | Luật |
|---|---|---|
| set_light | {"level":50} | Gán light theo enum |
| set_co2 | {"level":100} | Gán co2 theo enum |
| run_trial | {} | Append {light,co2,rate_index}; tối đa 10 trials, quá giới hạn TRIAL_LIMIT |
| finish | {} | Cần có trial ở cả light 0,50,100 với co2=100; thiếu INSUFFICIENT_TRIALS; đúng => completed |

Duplicate trial được phép, vẫn tính 10. Tất cả action accepted trả OK ngoại trừ finish thành công COMPLETED. Không tự hoàn thành khi chỉ kéo slider. Trial giữ nguyên kể cả thay điều kiện sau đó. Để tránh bế tắc, UI cảnh báo còn bao nhiêu trial và điều kiện cần; nếu hết slot chưa đạt, tạo attempt mới. Rejection không sửa state. Không thêm action xóa trial trong v1.

## B. UI

- SVG bình nước/cây/đèn; Canvas hoặc CSS animation bọt khí theo index **của lần thử mới nhất** (trước trial không hiển thị số liệu đo); thông số hiện tại tách khỏi kết quả đã ghi.
- Điều khiển mức 5 nấc bằng input phù hợp, nút chạy lần thử, bảng trial (ánh sáng, CO₂, chỉ số), Chart.js scatter (x=light, y=rate_index, series theo co2) và bảng thay thế accessible. Chart chỉ phản ánh trials đã chạy, không tự thêm dữ liệu.
- Hướng dẫn giữ CO₂=100 khi nghiên cứu ánh sáng, hoàn thành khi đủ ba điều kiện. Gắn nhãn "Chỉ số quang hợp tương đối – dữ liệu mô phỏng minh họa, không phải số đo thực nghiệm". Không nói cây tạo bọt thực tế theo tỷ lệ chính xác này.

## C. Cases bắt buộc

- CO₂=100, light 0/50/100 ⇒ trial index 0/70/100; finish completed.
- light=100, co2=25 ⇒ 40; light=0/co2=0 ⇒ 0. Thay level không sửa trial cũ.
- finish thiếu các điều kiện hoặc CO₂ khác 100 ⇒ INSUFFICIENT_TRIALS; trial thứ 11 ⇒ TRIAL_LIMIT; level=60/string/bool ⇒ INVALID_ACTION; action sau completed => ALREADY_COMPLETED.
- UI chart số điểm bằng số trial, thay level chưa run không thêm point, mỗi CO₂ có series, không crash khi rời view.
