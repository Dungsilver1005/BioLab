# Phase 4 — audit và lựa chọn thí nghiệm (2026-11-29)

## Hiện trạng đã kiểm tra
Ba record canonical trong data/experiments.json: onion-epidermis (khối 6, tiêu bản biểu bì hành), photosynthesis-light (khối 7, ánh sáng/CO₂ và chỉ số tương đối), seed-germination (khối 7, nước/nhiệt/oxy, hai khay theo ngày). Tất cả version 1; giữ nguyên nội dung, reducer, fixture và lịch sử.

JS/Python registry gọi initial/validate/reduce thuần. State gồm experiment_id/version/status/data, action có type/params strict; schema sai không log/phạt, domain reject giữ state. Engine deep-copy và validation trước completed guard. Scoring server max(0,100−5×rejected_count), chỉ có điểm khi completed.

lab.js/controller mount/render/destroy nhận LocalTransport cho guest hoặc HttpTransport cho student. View SVG/Canvas/CSS và button/drag-drop, không gọi HTTP trực tiếp. Bảng/Chart.js của quang hợp và khay hạt có thể tái dùng cách render snapshot. Component thao tác nguồn→đích nên tách mới, không sửa cơ chế lab cũ.

Flask routes→services→repositories. experiments JSON tám field strict được seed map id→slug/ObjectId; API projection explicit. attempts tham chiếu ObjectId experiment và version; state/log lưu MongoDB. Dispatch cùng transaction/session + CAS last_seq, unique attempt/seq; exact replay, owner/role/CSRF, reload GET authoritative. Reset tạo attempt mới, giữ lượt cũ. Không cần collection/engine mới. Gate Atlas phát hiện cần mở rộng BSON state/action whitelist; kế hoạch additive bên dưới thay nhận định schema ban đầu. Seed $setOnInsert + transaction, conflict fail, không overwrite.

## Danh sách đích

| ID version 1 | Khối | Nội dung / tương tác | Loại |
|---|---|---|---|
| onion-epidermis | 6 | Biểu bì hành; giữ nguyên | Thực hành mô phỏng hiện có |
| protist-observation | 6 | Chuyển mẫu, lamen, vật kính/lấy nét, so sánh trùng roi/trùng giày | Thực hành theo SGK |
| cell-comparison | 6 | Chọn tiêu bản lá/động vật, vật kính/lấy nét, quan sát và đối chiếu | Mô phỏng kiến thức |
| photosynthesis-light | 7 | Ánh sáng và CO₂; giữ nguyên | Mô hình minh họa hiện có |
| seed-germination | 7 | Điều kiện nảy mầm; giữ nguyên | Thực hành mô phỏng hiện có |
| stem-water-transport | 7 | Hai cốc/cành, nước màu/đối chứng, thời gian, cắt quan sát | Thực hành theo SGK |
| starch-digestion | 8 | Tinh bột/enzyme/đối chứng, nhiệt độ, ủ, thử iodine | Mô phỏng kiến thức mở rộng |
| lung-ventilation | 8 | Lắp chai/bóng/ống/màng, đóng kín và kéo/đẩy màng | Mô hình kiến thức mở rộng |
| mitosis-model | 9 | Nhân đôi/xếp NST, gắn thoi, phân li và chia tế bào | Mô phỏng kiến thức |
| dna-complement | 9 | Ghép A–T/G–C vào các vị trí, sửa cặp sai | Mô hình kiến thức |

Phân bố 3/3/2/2, thêm đúng 7. Các nhóm không trùng mục tiêu lab cũ; tận dụng microscopy, source/target, hai mẫu đối chứng và controls. Mendel/P07 và 3D vẫn ngoài scope.

## Nguồn giáo dục và giới hạn
Đã tra cứu 2026-11-29. Chỉ dùng ý kiến thức, không sao chép trang sách/hình/asset.

- [NXB Giáo dục: KHTN6, bài 31](https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/shs-khoa-hoc-tu-nhien.4492013783): quan sát nguyên sinh vật bằng tiêu bản và kính hiển vi. Nguồn xác nhận khối 6/thực hành; mô hình chỉ chọn hai đại diện.
- [OpenStax Biology 2e 4.3](https://openstax.org/books/biology-2e/pages/4-3-eukaryotic-cells): đối chiếu cấu trúc tế bào. Lab khối 6 dùng tế bào lá có lục lạp; không khẳng định mọi tế bào thực vật có lục lạp, không lặp mẫu hành.
- [NXB Giáo dục: SGV KHTN7](https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/sgv-khoa-hoc-tu-nhien.4492015452): trao đổi/vận chuyển nước ở thực vật, cơ sở chọn hoạt động khối 7. Chỉ minh họa đường nước qua mạch gỗ, không suy ra tốc độ thật.
- [NXB Giáo dục: SGV KHTN8](https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/sgv-khoa-hoc-tu-nhien.4492016197): hệ cơ quan người. Hai mô hình khối 8 bổ trợ kiến thức; không gắn nhãn bài thực hành bắt buộc của chương trình.
- [OpenStax 34.3](https://openstax.org/books/biology-2e/pages/34-3-digestive-system-processes): amylase phân giải tinh bột, không trực tiếp tạo toàn bộ glucose. Thử iodine chỉ chỉ ra tinh bột còn/không còn trong mô hình.
- [OpenStax 39.3](https://openstax.org/books/biology-2e/pages/39-3-breathing): cơ hoành, thể tích/áp suất và thông khí. Chai cứng không mô tả cơ liên sườn, trao đổi khí hoặc bệnh lý; không hướng dẫn y khoa.
- [OpenStax 10.2](https://openstax.org/books/biology-2e/pages/10-2-the-cell-cycle): nhân đôi xảy ra trước nguyên phân, phân li và chia tế bào giữ bộ NST ở tế bào con. Sơ đồ 2n=4 là quy ước minh họa, không phải bộ NST người.
- [OpenStax 14.2](https://openstax.org/books/biology-2e/pages/14-2-dna-structure-and-sequencing): hai mạch ngược chiều và cặp base bổ sung; DNA 6 vị trí là mô hình, không chuỗi gene thật.
- [NXB Giáo dục: SGV KHTN9, bài38 và43](https://sachdientu.nxbgd.vn/thu-vien-so/doc-sach/sgv-khoa-hoc-tu-nhien.4492020956): xác nhận DNA bổ sung và kết quả/ý nghĩa nguyên phân ở khối 9. SGV không yêu cầu đi sâu diễn biến từng kì; thao tác xếp NST/gắn thoi trong BioLab là mô hình bổ trợ mở rộng, cần giáo viên cân nhắc mức chi tiết. Không gắn nhãn thực hành bắt buộc.
- [ĐHSP Hà Nội, tài liệu tập huấn CTGDPT2018](https://dtbdtx.hnue.edu.vn/Portals/0/Tai%20lieu%20tap%20huan%20mon%20Khoa%20hoc%20tu%20nhien.pdf) là cơ sở cách tổ chức hoạt động tìm hiểu tự nhiên. [Bản chương trình được trường Phong Phú đăng](https://thcsphongphu.hcm.edu.vn/van-ban/chuong-trinh-giao-duc-pho-thong-mon-khoa-hoc-tu-nhien/vbctmb/64151/473422) xác nhận số hiệu; tệp PDF tải lỗi nên không dùng để khẳng định đã đọc toàn văn.

Giáo viên cần thẩm định: phân phối khối 6/8/9 theo bộ SGK thực dùng, thuật ngữ NST/DNA, mức chi tiết nguyên phân, giới hạn mô hình enzyme/tiêu bản và mục tiêu thực hành. Mọi nội dung hiện ở mức demo nội bộ chưa thẩm định. Thời gian thực hành là ước tính UX; thời gian mô phỏng và hình màu là định tính, không số đo khoa học.

## Kế hoạch kỹ thuật
Giữ catalog seed tám field để ba record cũ no-op. Metadata bổ sung (topic/difficulty/duration/principle/results/explanation) ở file nội dung công khai riêng, merge khi xuất API; không lưu attempt/client score từ metadata. API bổ sung field có whitelist, không thay endpoint/body/state/scoring cũ. Các spec GRADE06–09 chốt initial/actions/preconditions/completion trước fixtures/reducers. Mỗi nhóm xong chạy parity và browser; gate Atlas thật/final regression tại P04-08.

## Baseline
`.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider --tb=short --basetemp=.cache/pytest-p0401`: 136 PASS, 25 SKIP Atlas (chưa chạy trong baseline offline). `npm.cmd test`: 34 PASS. Không coi baseline là nghiệm thu Phase 4.

## Hiệu chỉnh audit sau gate Atlas
Lượt full gate đầu:192 PASS/7 FAIL, cả7 fail tạo attempt503 vì BSON validator lõi chỉ có3 state và whitelist action cũ. Đây là thiếu sót audit, không lỗi reducer. Cần migration additive đã được phạm vi D24 cho phép: thêm7 nhánh strict/bounded, giữ nguyên3 nhánh v1 cũ; không thay hợp đồng reducer/điểm/API hoặc document. `scripts/migrate_phase04_validators.py` preflight cả2 schema đúng bản đã biết, không nhận schema lạ, không tắt validation, không ghi đè document/index. DDL từng collection có checkpoint/no-op, không transaction; chỉ cho dùng lab mới khi cả2 verified. User/experiments validators giữ nguyên. Gate migration test thật hai lần đã PASS, lần đầu đổi2 validator, lần sau no-op; counts cả4 collections giữ nguyên. Sau sửa: full Python+Atlas209 PASS/no skips; JS61 PASS; Chrome guest/auth/Phase3/persistence đủ7 lab mới PASS. Migration/seed development thật thêm7 record rồi no-op, giữ nguyên3 record cũ và business counts; đủ gate local P04-08.
