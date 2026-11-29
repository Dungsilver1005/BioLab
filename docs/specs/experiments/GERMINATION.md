# seed-germination — Điều kiện nảy mầm

Version 1, khối 7 dự kiến. Mục tiêu: đối chứng và thay đổi đúng một biến, theo dõi theo thời gian. Nước, nhiệt độ phù hợp và oxy là điều kiện mô hình; nhu cầu ánh sáng tùy loài nên không đặt ánh sáng là điều kiện bắt buộc chung. Dùng 10 hạt/khay, số liệu giả lập minh họa.

## A. State và luật

Initial `data`:
```json
{"control":{"water":true,"temperature":"suitable","oxygen":true},"test":{"water":false,"temperature":"suitable","oxygen":true},"started":false,"day":0,"history":[]}
```

- `configure_tray` params: `tray` enum control/test, `water` bool, `temperature` enum suitable/cold, `oxygen` bool. Trước start replace cấu hình khay (không lưu tray field); sau start reject `CONDITIONS_LOCKED`.
- `start` params `{}`. Nếu started `ALREADY_STARTED`; nếu control không đủ water=true, suitable, oxygen=true ⇒ `INVALID_CONTROL`; nếu test khác control không đúng 1 field ⇒ `ONE_VARIABLE_ONLY`. Nếu đúng, started=true, day=0, history=[{"day":0,"control_count":0,"test_count":0}].
- `advance_day` params `{}`. Chưa started ⇒ `NOT_STARTED`; day=5 ⇒ `DAY_LIMIT`. Còn lại day+=1 và append row cùng schema.
- `finish` params `{}`. Chưa started ⇒ `NOT_STARTED`; day<5 ⇒ `NOT_ENOUGH_DAYS`; còn lại completed.
- Count(day, tray): nếu thiếu water hoặc oxygen thì 0 mọi ngày; nếu cold thì [0,0,0,1,1,2] theo ngày 0–5; nếu đủ điều kiện suitable thì [0,0,2,5,8,9]. Không random, không tuyên bố mọi hạt ngoài đời có cùng kết quả. Rejection không sửa state; accepted OK trừ finish COMPLETED.

## B. UI

Hai khay 10 hạt SVG hoặc Canvas; toggle nước/oxy, chọn nhiệt độ; nút bắt đầu và tiến 1 ngày. Khóa cấu hình sau start; show day và số hạt. Mô phỏng nhanh ngày 0–5, không cần chờ thực tế. Bảng history accessible, có thể dùng Chart.js line cho hai series; nếu không làm chart ở task này, bảng là bắt buộc. Gắn nhãn số liệu giả lập và hướng dẫn so sánh với đối chứng.

## C. Cases bắt buộc

- Default (test thiếu nước), start, day 0–5, counts control [0,0,2,5,8,9], test đều 0; finish completed.
- Test cold duy nhất => day5 test=2; test thiếu oxy duy nhất => 0; control thiếu nước ⇒ INVALID_CONTROL; test giống control hoặc khác hai yếu tố ⇒ ONE_VARIABLE_ONLY.
- configure sau start => CONDITIONS_LOCKED; advance trước start => NOT_STARTED; finish day4 ⇒ NOT_ENOUGH_DAYS; advance day6 ⇒ DAY_LIMIT; sai enum/bool => INVALID_ACTION; after completed => ALREADY_COMPLETED.
