# Khối 9 — mô hình nguyên phân và DNA v1

Nguồn/giới hạn PHASE04_AUDIT. Không triển khai Mendel optional; hình tự tạo, mô hình kiến thức bổ trợ, giáo viên cần xác nhận mức chi tiết theo bộ SGK.

SGV KHTN9 (NXB Giáo dục, bài38/43) xác nhận hai chủ đề; chương trình không yêu cầu đi sâu từng kì nguyên phân. Phần xếp NST/thoi là mở rộng để giải thích kết quả, không bài thực hành bắt buộc.

## mitosis-model
Initial `{duplicated:false,aligned:[],spindle:false,separated:false,daughter_cells:0,step:0}`. Mô hình tế bào động vật 2n=4; NST đơn trước nhân đôi, NST kép sau nhân đôi; phân li tạo hai nhóm mỗi nhóm4 NST đơn. Không dùng số 4 cho tế bào người.
Actions strict: duplicate `{}`, use_tool `{tool:chromosome_1|chromosome_2|chromosome_3|chromosome_4|spindle,target:equator|cell}`, separate `{}`, divide `{}`.
Duplicate mô tả kì trung gian trước nguyên phân: duplicated true/step1, lặp ALREADY_SET. Tool chromosome cần target equator, spindle cần target cell; sai WRONG_TOOL_TARGET. Cả hai cần duplicated (DUPLICATE_FIRST), sau separated LOCKED. Chromosome thêm số1–4 không trùng, spindle=true; đều step2. Thứ tự NST và spindle tùy chọn. Separate cần duplicated, đủ4 aligned, spindle; lần lượt reject DUPLICATE_FIRST/ALIGN_FIRST/SPINDLE_FIRST, lặp ALREADY_SET. Separate true step4. Divide cần separated, nếu thiếu SEPARATE_FIRST; đúng daughter_cells2/step5/completed. Không có finish/next trong contract này.

## dna-complement
Initial `{template:["A","T","G","C","C","A"],pairs:[null,null,null,null,null,null],step:0}`.
Actions use_tool `{tool:A|T|G|C,target:position_1|...|position_6}`, finish `{}`.
Mỗi slot cần base bổ sung của template: T,A,C,G,G,T. Sai WRONG_BASE giữ state, đúng thay pairs tại vị trí, step=min(4,số slot đã ghép). Có thể chọn vị trí theo thứ tự bất kỳ, ghép lặp cùng base đúng hợp lệ không tăng count. Finish cần cả6 đúng (BUILD_FIRST nếu thiếu), step5/completed. UI ghi rõ mạch mẫu5′→3′ và mạch đối3′→5′; là hình thang phẳng, không mô tả cấu trúc xoắn/enzymes tái bản đầy đủ.

Schema sai/completed/scoring theo contract chung. Fixtures đủ thứ tự đảo, preconditions/schema/boundary/after-completion/determinism/nonmutation; Atlas/owner/resume/replay/reset bắt buộc P04-08.
