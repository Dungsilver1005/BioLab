# Hai lab khối 6 — contract v1

IDs: protist-observation (euglena/paramecium), cell-comparison (leaf/animal). Sử dụng contract chung, registry và scoring hiện tại. Nguồn/giới hạn: PHASE04_AUDIT. Lá minh họa có thành và lục lạp; tiêu bản động vật có màng/nhân, không thành/lục lạp. Hai nguyên sinh vật có hình dạng và cơ quan di chuyển khác nhau; hình vẽ định tính tự tạo.

Initial data: `{sample:null,covered:false,mounted:false,objective:10,focused:false,observed:[],step:0}`.

Actions strict:
- use_tool `{tool: <sample>_sample|water|coverslip|prepared_slide, target:slide|microscope}`.
- set_objective `{x:10|40}`, focus `{mode:coarse|fine}`, observe `{}`, finish `{}`.

Sample→slide thay tiêu bản (giữ observed), clear covered/mounted/focused, objective=10, step=1; nước→slide WRONG_SAMPLE. Lamen→slide cần sample, step=2. Tiêu bản→microscope cần covered, step=3. Mọi tool/target không phù hợp WRONG_TOOL_TARGET; làm lại cùng tool đúng vị trí hợp lệ.

Vật kính/focus/observe cần mounted. Tăng 40 cần focused ở 10; đổi vật kính clear focus, giữ nguyên không clear. Chỉnh thô chỉ ở 10, fine dùng cả hai. Observe cần focused và 40; ghi sample đúng một lần, step=4+observed.length. Có thể quan sát hai mẫu theo bất kỳ thứ tự, đổi lại mẫu và hạ vật kính hợp lệ. Finish cần observed đủ 2 mới completed (step=7). Không ép thứ tự giữa hai mẫu. Reducer rejection không mutate. Schema sai INVALID_ACTION, completed guard theo contract chung.

Tests độc lập cho từng ID: full expected fixture đúng/sai/thay mẫu/lấy nét/schema/biên/completed, order đảo, local score và browser; Atlas save/replay/owner/reset ở P04-08.
