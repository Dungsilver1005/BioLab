# Khối 8 — hai mô hình bổ trợ v1

Nguồn/giới hạn PHASE04_AUDIT; không thu số liệu sức khỏe, không hướng dẫn thao tác trên người.

## starch-digestion
Initial `{tubes:{control:{starch:false,additive:null,iodine:false,color:null},test:{starch:false,additive:null,iodine:false,color:null}},temperature:"warm",incubated:false,step:0}`.
Actions: use_tool `{tool:starch|amylase|water|iodine,target:control|test}`, set_temperature `{value:cold|warm|boiled}`, incubate `{}`, finish `{}`.
Starch vào ống step1; water/amylase cần starch rồi đặt additive step2, có thể đổi trước ủ. Iodine cần incubated; lặp trên ống đã thử TESTED. Trước ủ có thể chuẩn bị ống/điều kiện theo bất kỳ thứ tự. Incubate yêu cầu cả hai starch, control water/test amylase (PAIR_REQUIRED); lặp ủ hoặc đổi mẫu/nhiệt sau ủ LOCKED. Ủ step4; thử iodine từng ống step5. Color amber chỉ khi có amylase và warm, mọi trường hợp còn lại blue_black. Cold biểu diễn còn tinh bột sau khoảng quan sát ngắn; không nói enzyme bị mất hoạt tính hoàn toàn. Boiled biểu diễn enzyme đã biến tính. Không có mốc thời gian/nồng độ định lượng. Finish cần iodine cả hai, step6/completed. Amylase không trực tiếp chuyển mọi tinh bột thành glucose; iodine chỉ phát hiện tinh bột, không xác định sản phẩm cuối.

## lung-ventilation
Initial `{parts:[],sealed:false,diaphragm:"rest",air:"rest",observed:[],step:0}`.
Actions: use_tool `{tool:tube|balloons|membrane,target:chamber}`, set_seal `{sealed:boolean}`, move_diaphragm `{direction:down|up}`, finish `{}`.
Lắp part bất kỳ thứ tự, không lặp mảng, step=min(3,parts.length). Seal thay true/false đặt diaphragm/air rest, giữ observed, không bắt buộc lắp trước. Move cần đủ3 part, diaphragm đổi theo direction. Nếu hở, air=still, accepted true/AIR_LEAK, không thêm observed; vẫn là thử nghiệm khoa học hợp lệ nên không phạt. Nếu kín, down→in và up→out, thêm direction đúng một lần, step4. Finish cần đủ hai hướng observed, step5/completed. Màng cao su mô phỏng cơ hoành; bóng không tự co cơ; chai cứng bỏ qua cơ liên sườn/trao đổi khí/bệnh lý. Không thể coi mô hình là cơ thể thật.

Common strict schema, reject giữ state, completed, score theo contract chung. Tests mọi điều kiện nhiệt/độ kín, thứ tự lắp/chuẩn bị đảo, thiếu mẫu/bước, biên, schema và fixtures parity; persistence gate P04-08.
