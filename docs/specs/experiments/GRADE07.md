# stem-water-transport — v1

Nguồn/giới hạn: PHASE04_AUDIT. Hai cành cần tây tương đương, nước màu đi trong mạch gỗ. Không khẳng định toàn thân đổi màu hoặc dự đoán tốc độ thật.

Initial data `{cups:{control:{stem:false,dye:"clear"},test:{stem:false,dye:"clear"}},started:false,elapsed:0,observed:[],step:0}`.

Actions strict: use_tool `{tool:celery|dye_red|dye_blue|scissors,target:control|test}`, start `{}`, advance_time `{}`, finish `{}`.

Trước start: celery đặt cành vào cốc, dye_red/dye_blue đổi màu nước, theo bất kỳ thứ tự. step=1 sau chuẩn bị. Có thể thử đặt màu sai cốc; start chỉ accepted khi cả hai có cành, control clear và test red/blue, không mutate khi reject CONTROL_REQUIRED. Sau start step=2, các thao tác sửa mẫu LOCKED.

advance_time cần started, elapsed tăng 1 đến 2, step=2+elapsed; mốc 0/1/2 là minh họa không phải giờ. Vượt2 TIME_LIMIT. Scissors cần started/elapsed2; ghi target quan sát đúng một lần, step=4 khi một cốc và step=4 khi hai cốc (hoàn thành riêng step5). Không bắt buộc thứ tự cắt hai cốc. Finish cần hai cốc observed, completed step5. Cắt không đổi màu; view lấy dye/elapsed để vẽ đường nước/lát cắt. Schema sai và completed theo contract chung; chấm quy trình hiện có.
