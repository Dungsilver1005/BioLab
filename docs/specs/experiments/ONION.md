# onion-epidermis — Quan sát tế bào biểu bì hành

Version 1, khối 6 dự kiến. Mục tiêu: hiểu quy trình tạo tiêu bản đơn giản, dùng vật kính từ thấp lên cao, quan sát hình dạng và thành tế bào. Không mô phỏng thuốc nhuộm/hóa chất; hình ảnh là sơ đồ, nhân không chắc quan sát được trên tiêu bản không nhuộm.

## A. State và action

Initial `data`: `{"step":0,"objective":null,"focused":false}`. `step` là số bước chuẩn bị hoàn thành (0–5); bước 5 là vùng quan sát. `objective` null hoặc 4/10/40, là độ phóng đại vật kính; thị kính giả định 10× nên tổng 40×/100×/400×. `focused` boolean.

| step hiện tại | `use_tool` params (tool,target) | tác động khi đúng |
|---|---|---|
| 0 | forceps, onion | Lấy mẫu, step=1 |
| 1 | onion_sample, slide | Đặt mẫu lên lam, step=2 |
| 2 | dropper, slide | Nhỏ nước, step=3 |
| 3 | coverslip, slide | Đặt lamen, step=4 |
| 4 | prepared_slide, microscope | Đặt tiêu bản, step=5, objective=4, focused=false |

Action schemas (chỉ các field dưới):
- `use_tool`: `tool` enum forceps/onion_sample/dropper/coverslip/prepared_slide; `target` enum onion/slide/microscope. Cặp không đúng bước hoặc step=5: `WRONG_TOOL_TARGET`.
- `set_objective`: `x` int enum 4/10/40. Nếu step <5: `NOT_MOUNTED`. Nếu x bằng hiện tại, OK không đổi. Nếu tăng, yêu cầu đã focus vật kính hiện tại (`FOCUS_FIRST`) và chỉ tăng một mức 4→10→40 (`START_LOW` nếu bỏ qua); kiểm tra FOCUS_FIRST trước START_LOW. Giảm về mức thấp hơn được phép. Khi đổi, focused=false.
- `focus`: `mode` enum coarse/fine. Nếu step <5: `NOT_MOUNTED`. coarse chỉ tại objective=4 (`USE_FINE_FOCUS` ở mức khác). Hợp lệ set focused=true.
- `observe`: params `{}`; nếu step<5 `NOT_MOUNTED`, nếu chưa focus `FOCUS_FIRST`, còn lại status=completed, feedback `COMPLETED`.

Mọi action accepted chưa hoàn thành trả `OK`. Domain rejection giữ state. `observe` cho phép hoàn thành ở vật kính bất kỳ đã lấy nét; hướng dẫn khuyến khích thử 10×/40× trước khi kết thúc.

## B. UI/observations

Bàn dụng cụ SVG + hình kính hiển vi tự vẽ. Drag/drop đúng hoặc sai đều chuyển `use_tool` với tool/target đã chọn; click/chạm/bàn phím chọn nguồn và đích tương đương. Vùng Canvas vẽ hình tế bào khi mounted, focus chưa đạt thì mờ/nhãn; sau focus thấy thành tế bào, hình gần chữ nhật, nhiều tế bào ở mức thấp, ít nhưng lớn ở mức cao. Không vẽ nhân là chi tiết chắc chắn thấy; nhãn phân biệt sơ đồ minh họa. CSS animation nhẹ, có reduced motion. Nút điều chỉnh vật kính/lấy nét/quan sát, hướng dẫn tiếng Việt, tiến độ 0–5 + hoàn thành. View không tự ghi điểm.

## C. Cases bắt buộc

- dropper→slide ở step 0 => reject; state không đổi; sau đó đúng pair vẫn tiến được.
- mount đủ 5 bước, đổi 10 trước lấy nét => FOCUS_FIRST; focus coarse ở 4, bỏ 10 lên 40 => START_LOW; đổi 10 và focus fine, đổi 40 và coarse => USE_FINE_FOCUS; focus fine rồi observe => completed.
- Observe trước mount / chưa focus; giảm vật kính làm mất focus; objective 100 hoặc thiếu params => INVALID_ACTION; action sau completed => ALREADY_COMPLETED.
- UI: chỉ chọn nút không đủ thay cho drag/drop; kiểm tra cả hai đường thao tác; reset tạo state mới, không nhân đôi event listeners.
