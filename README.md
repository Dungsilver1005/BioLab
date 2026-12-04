# BioLab

**Phần mềm mô phỏng phòng thí nghiệm Sinh học dành cho học sinh trung học cơ sở.**

BioLab là ứng dụng web thực hành Sinh học ảo: học sinh thao tác với dụng cụ, thay đổi điều kiện, quan sát hiện tượng và nhận phản hồi. Định hướng hiện tại là phòng thí nghiệm chuyên sâu; lớp học, giao bài, báo cáo, quiz, dashboard và CSV được hoãn (DEFERRED). Sản phẩm bổ trợ, không thay thế thực hành thật.

> BioLab hiện có đúng 10 mô phỏng cho khối 6–9 (3/3/2/2). Ba lab cũ giữ ID/version 1; bảy lab mới gồm nguyên sinh vật, so sánh tế bào, vận chuyển nước, tiêu hóa tinh bột, thông khí phổi, nguyên phân và DNA bổ sung. Khách thử không lưu; student dùng backend chấm điểm/lưu lượt. Phase 4 local P04-01–08 DONE: Python+Atlas209 PASS/no skips, JS61 PASS, Browser E2E cả10 lab PASS. [Evidence](tests/e2e/phase04.md). P01-04 Vercel giữ BLOCKED; không deploy. Xem [STATUS](docs/workflow/STATUS.md).

## Công nghệ đã chọn

HTML/CSS/JavaScript (ES modules), HTML Drag and Drop + thao tác tương đương bằng bàn phím/chạm, SVG, CSS Animation, Canvas API, Chart.js, Three.js, Blender; Python Flask, MongoDB Atlas qua PyMongo; Git/GitHub, VS Code, Vercel; cấu hình Environment Variables; trợ lý rule-based, LLM API tùy chọn.

## Kiến trúc mục tiêu

Browser → Vercel public/ (HTML/CSS/JS) → /api/* Flask Function → services → PyMongo repositories → MongoDB Atlas. Root app.py export app, backend/app.py là factory. Steps nhúng trong experiments; action logs riêng, server quyết định điểm. Không filesystem persistence hoặc kết nối DB từ frontend.

Biến env: MONGODB_URI, MONGODB_DB_NAME=biolab_dev, SECRET_KEY; LLM_API_KEY tùy chọn. Bootstrap/catalog chạy không DB; LLM chưa được tích hợp. [.env.example](.env.example) chỉ chứa placeholder, không tự nạp `.env`. Development/Testing/Preview/Production cách ly, không commit URI/key thật. Xem [cấu hình](docs/specs/02-ARCHITECTURE.md#e-local-run-và-cấu-hình) và [deployment/security](docs/specs/08-QUALITY_DEPLOYMENT.md).

## Bắt đầu

Cần Python 3.12 (baseline Vercel) và Node.js 22–24/npm. Các lệnh chạy từ thư mục gốc.

PowerShell (dùng `py -3.12` nếu Python chưa có trong PATH):

```powershell
py -3.12 -m venv .venv
./.venv/Scripts/python.exe -m pip install -r requirements-dev.txt
npm.cmd ci
npm.cmd run build:vendor
./.venv/Scripts/python.exe -m pytest
npm.cmd test
./.venv/Scripts/python.exe -m flask --app app run
```

Linux/macOS:

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
npm ci
npm run build:vendor
python -m pytest
npm test
python -m flask --app app run
```

Mở `http://127.0.0.1:5000/`. Flask adapter local chỉ phục vụ `/` và file public được cho phép; Vercel dùng CDN cho `public/`, API dùng root `app.py`. Không đặt URL `/public` hoặc `/static`. Không dùng Flask dev server cho production.

Vendor dùng Chart.js 4.6.2, Three.js 0.187.0 và esbuild 0.28.2 đã pin trong lockfile. Sau `npm ci`, chạy `npm run build:vendor` trước khi test hoặc mở ứng dụng; script tạo `public/vendor/chart.js` và `public/vendor/three.js` (THREE + OrbitControls cùng một ESM), không bundle mã app, không dùng CDN bên ngoài. Giữ license Chart.js/@kurkle/color/Three.js. Vercel chạy `npm ci --include=dev && npm run build:vendor` qua `buildCommand` trong `vercel.json`; Flask preset phục vụ `public/` qua CDN, không đặt output directory khác. Không dựa vào vendor bị ignore trên máy local để deploy. View dùng [scatter data `{x,y}`](https://www.chartjs.org/docs/latest/charts/scatter.html) và [destroy chart khi rời lab](https://www.chartjs.org/docs/latest/developers/api.html); bảng HTML cung cấp cùng dữ liệu đã ghi.

Thư viện ở `/#/experiments`, từng lab ở `/#/lab/<slug>`. Ba thí nghiệm v1 gốc: `onion-epidermis` (khối 6), `photosynthesis-light` và `seed-germination` (khối 7), version 1. API đọc JSON theo đường dẫn module, không phụ thuộc thư mục đang chạy; catalog thiếu/sai làm startup thất bại rõ ràng. Không có dữ liệu quiz/đáp án trong API hoặc public.

Demo local: ở lab hành, kéo thả hoặc chọn nguồn rồi chọn đích để chuẩn bị tiêu bản, lấy nét rồi quan sát. Ở quang hợp, giữ CO₂=100 và chạy ánh sáng 0/50/100 trước khi hoàn thành; bảng/biểu đồ chỉ dùng trial đã ghi. Ở nảy mầm, giữ đối chứng đủ điều kiện, thay đúng một biến ở khay thử nghiệm, bắt đầu rồi tiến đến ngày 5. Mỗi lab có nút tạo lượt mới; thao tác bằng bàn phím hoặc chạm được hỗ trợ. Không cần tài khoản, MongoDB hay LLM để chạy cả 10 mô phỏng local.

Hình ảnh, chỉ số và số hạt đều là mô phỏng minh họa. Nội dung chưa được giáo viên thẩm định, chỉ dùng demo nội bộ. Đã có đăng ký/đăng nhập/đăng xuất, server grading/logs và lưu/resume thực hành; lớp/giao bài/báo cáo/quiz chưa triển khai. Xem [Phase 2 smoke](tests/e2e/phase02.md), [auth smoke](tests/e2e/auth.md) và [Phase 3 smoke](tests/e2e/phase03.md).

Khi môi trường kiểm thử có Playwright/Chrome, giữ Flask chạy ở terminal riêng rồi dùng `node tests/e2e/run-phase02.mjs`. Có thể đặt `BIOLAB_PLAYWRIGHT_MODULE` tới `index.mjs` của Playwright hoặc playwright-core có sẵn (không phải dependency runtime của app), `BIOLAB_BASE_URL` tới server local (mặc định `http://127.0.0.1:5000`), và `BIOLAB_BROWSER_PATH` nếu cần binary khác. Suite chạy lần lượt shell regression, hành, quang hợp và nghiệm thu chạm/bàn phím ba lab; ảnh ở `test-results/` được ignore.

## Phase 4 — thực hành theo khối lớp

Preview phiên này: http://127.0.0.1:5036/#/experiments (loopback, MongoDB development; không deploy). Đăng ký tài khoản giả danh để lưu/tiếp tục thực hành; không có tài khoản sản phẩm mặc định.

Thư viện `/#/experiments` có tìm kiếm không dấu và bộ lọc tất cả/6/7/8/9. Thẻ có hình tự vẽ, chủ đề, độ khó, thời lượng học dự kiến và nút bắt đầu; student có trạng thái/tiếp tục/xem kết quả của lượt gần nhất từng lab. Thời lượng chỉ ước tính trải nghiệm học, không phải thời gian hiện tượng sinh học.

- Khối6: biểu bì hành (v1 gốc), `protist-observation`, `cell-comparison`. Với hai lab mới, chọn mẫu→lam→lamen→kính; lấy nét10× rồi40×, ghi đủ hai mẫu theo thứ tự tùy chọn.
- Khối7: quang hợp và nảy mầm (v1 gốc), `stem-water-transport`. Đặt hai cành, chỉ thử nghiệm thêm màu, bắt đầu/tiến hai mốc, dùng kéo trên từng cốc để so sánh lát cắt.
- Khối8: `starch-digestion` dùng hai ống tinh bột, đối chứng thêm nước/thử nghiệm amylase, chọn điều kiện nhiệt, ủ rồi thử iodine; `lung-ventilation` lắp 3 bộ phận, đóng kín/kéo/đẩy màng và so sánh bình hở.
- Khối9: `mitosis-model` nhân đôi trước nguyên phân, xếp 4 NST kép/gắn thoi, phân li rồi chia tế bào; `dna-complement` chọn nucleotide và ghép vị trí bất kỳ theo A–T/G–C, hai mạch ngược chiều.

Mọi lab có quy trình sai/feedback tiếng Việt và reducer JS/Python thuần; guest reset tạo state mới, student tạo attempt mới giữ lượt cũ. [Nguồn, audit và giới hạn giáo dục](docs/workflow/PHASE04_AUDIT.md); [spec từng nhóm](docs/specs/experiments/README.md). Hai mô hình khối 8 là kiến thức bổ trợ, không gắn nhãn bài thực hành bắt buộc. Tất cả hình/dữ liệu minh họa, chờ giáo viên thẩm định.

Seed `data/experiments.json` vẫn 8 field như Phase 3; `data/experiment_content.json` bổ sung metadata API, không sửa record seed v1 cũ. BSON state/action whitelist cần migration additive strict; ba nhánh v1 cũ giữ nguyên. Maintenance chạy chủ động, seed lại no-op, không tự chạy trong startup/build. DB Phase 3 hiện hữu chạy `python -m scripts.migrate_phase04_validators` trước `python -m scripts.create_indexes` và `python -m scripts.seed_database`; chỉ dùng development/test đã cấp. Fresh DB chạy create_indexes trước để tạo schema mới, rồi migration là no-op. Schema/policy không phải bản đã biết sẽ bị chặn, không tự ghi đè. Xem [kế hoạch migration](docs/specs/04-DATABASE.md). D25 mở rộng ngoại lệ D23 cho Phase 4 local/exact DB test `biolab_test_p03_20261129`; app/seed chỉ `biolab_dev`, opt-in và guard giữ nguyên. Không cấp quyền mới/production/hosted.

Kiểm thử local (cần Playwright/Chrome sẵn có theo hướng dẫn ở trên):

```powershell
./.venv/Scripts/python.exe -m pytest tests/python -q -p no:cacheprovider
npm.cmd test
npm.cmd run build:vendor
node tests/e2e/run-phase02.mjs
node tests/e2e/phase04.mjs
node tests/e2e/library04.mjs
```

Gate lưu trữ: `python -m pytest tests/python --atlas-integration -q -p no:cacheprovider` cùng credential/guard test đã cấp; [kiểm thử Phase 4](tests/e2e/phase04.md) ghi kết quả thực tế, không coi SKIP là PASS. Browser persistence chạy `node tests/e2e/persistence04.mjs` vào server local cấu hình DB test; chỉ dùng tài khoản giả danh/fixture, không dữ liệu trẻ em thật.

## Kiểm chứng nền tảng Phase 01

Phase 3 local: D22 cho hoãn Vercel; D23 cho dùng credential development hiện có có quyền rộng hơn trong đúng phiên local, với test chỉ ghi `biolab_test_p03_20261129` và app/seed chỉ ghi `biolab_dev`. `BIOLAB_LOCAL_TEST_CREDENTIAL_EXCEPTION=true` chỉ áp dụng local/exact test DB, vẫn chặn production và hosted; mặc định strict credential isolation. P03-01 đã PASS Atlas gate. P03-01a đã khởi tạo bốn collections `users`, `experiments`, `attempts`, `action_logs` cùng strict BSON validators/indexes và ba records thí nghiệm trên development hiện có.

Maintenance chủ động từ thư mục gốc: DB Phase 3 hiện hữu chạy migration Phase 4 ở trên trước, sau đó `python -m scripts.create_indexes` rồi `python -m scripts.seed_database`, dùng các Environment Variables đúng development/test. Script chạy lại không đổi `_id` hoặc ghi đè catalog/version, conflict cần xử lý rõ ràng; không drop/reset hoặc tự chạy lúc startup/build. Integration schema: `python -m pytest tests/python/test_database_schema.py --atlas-integration -q`. Không commit URI hoặc truyền URI trên command line.

Catalog đọc repository và giữ canonical fallback cho metadata công khai khi mạng DB lỗi. Khi không có URI/secret, guest/catalog vẫn chạy offline; UI tài khoản vô hiệu, không có signed session ghi được. `GET /api/health` là liveness; `GET /api/ready` trả `200 {"status":"ready"}` sau ping bounded hoặc `503 STORAGE_UNAVAILABLE` an toàn, không tiết lộ cấu hình DB. Tiến độ/điểm private luôn lấy Atlas, không fallback sang state local.

Khi bật persistence phải cấp `SECRET_KEY` ổn định trong môi trường. API auth cần lấy CSRF qua `GET /api/session`, gửi `X-CSRF-Token` trên mọi POST. Đăng ký chỉ tạo student; giáo viên tạo chủ động bằng `python -m flask --app backend.app create-teacher` (prompt mật khẩu ẩn), không có tài khoản demo mặc định. Cookie HttpOnly/SameSite=Lax, Secure khi hosted. Rate-limit nhiều instances/chính sách vận hành thật chưa được nghiệm thu; bản hiện tại dành cho development local.

Persistence bật tự động khi có `MONGODB_URI`, hoặc đặt `BIOLAB_PERSISTENCE_ENABLED=true`; đặt `false` để giữ guest offline. URI thiếu/sai khi bật persistence sẽ fail cấu hình trước khi kết nối. `BIOLAB_ENV` chọn development/testing/preview/production, DB phải đúng namespace; preview/production yêu cầu `SECRET_KEY` ổn định. Không dùng credential production cho môi trường khác; có thể cấp `PRODUCTION_MONGODB_URI` riêng để guard từ chối reuse cùng credential. Test kiểm tra quyền thực tế trước khi đụng DB test.

Kiểm thử offline: `.venv/Scripts/python.exe -m pytest -q -p no:cacheprovider`. Integration P03-01 chỉ chạy rõ ràng bằng `.venv/Scripts/python.exe -m pytest tests/python/test_database.py --atlas-integration -q -p no:cacheprovider`, với `BIOLAB_TEST_MONGODB_URI` và `BIOLAB_TEST_DB_NAME=biolab_test_<run_id>` được cấp an toàn trong shell. Cần credential riêng chỉ có quyền trên đúng DB test ở cluster hiện có; không tạo cluster hoặc dùng DB development/production thay integration. Test này chỉ ping và đọc trong transaction thật, chưa tạo collection/index/seed. Không truyền secret trong tham số dòng lệnh hoặc history. Thiếu integration thì task chưa DONE.

Vercel CLI 68.0.0 được pin trong devDependencies, cài qua `npm ci` (Windows dùng `npm.cmd ci`). Không chạy `vercel` trống hoặc `vercel deploy`: đó là deploy thật. Chọn và link **dự án có sẵn**, không tạo cloud resource mới trong task này:

```powershell
./node_modules/.bin/vercel.cmd login
./node_modules/.bin/vercel.cmd link
./node_modules/.bin/vercel.cmd pull --environment=development
./node_modules/.bin/vercel.cmd build --environment=development
./node_modules/.bin/vercel.cmd dev --listen 127.0.0.1:3000
```

Trên Linux dùng `./node_modules/.bin/vercel` thay `.cmd`. Nếu sandbox không ghi được thư mục cấu hình global, có thể dùng `--global-config .cache/vercel-cli` nhất quán cho cả login/link/pull/build/dev. `.cache/`, `.vercel/` và các file `.env*` đều bị ignore. Chỉ chạy `pull` sau khi kiểm tra project link đúng môi trường; không chỉnh Atlas network hoặc bật dịch vụ trả phí để vượt gate.

Probe chỉ đọc các Environment Variables đã được đặt trong shell: `BIOLAB_ENV=development` (mặc định local), `MONGODB_URI` là Atlas SRV với TLS và credential development, `MONGODB_DB_NAME=biolab_dev` hoặc `biolab_dev_<suffix>`. Không có URI mặc định, không tự nạp `.env`; giữ URI/key ngoài history, log và Git. Nếu đặt biến trong PowerShell khác, process đang chạy không tự nhận được; mở shell mới hoặc đọc lại biến người dùng Windows. Không gửi secret vào chat.

```powershell
./.venv/Scripts/python.exe -m backend.database
./.venv/Scripts/python.exe -m pytest tests/python/test_platform_probe.py
```

Linux: `python -m backend.database`. Exit 0 chỉ khi ping thật thành công; exit 2 khi thiếu cấu hình hoặc không thể kết nối. Probe chỉ gửi `ping`, không seed/index/ghi nghiệp vụ; từ chối production/preview/testing và DB ngoài namespace development, không in host/URI/mật khẩu. MongoClient lazy, reuse có khóa, pool tối đa 5, operation timeout 6 giây. Không đóng client mỗi request. Health `/api/health` và catalog vẫn chạy không Atlas.

PyMongo 4.20.2 đã bao gồm DNS dependency; extra lịch sử `[srv]` không còn được cung cấp. Pin `dnspython==2.8.0` để kiểm chứng hỗ trợ SRV. Vercel dùng native Flask detection, không rewrite catch-all, không API forwarding; public CDN và backend được kiểm chứng riêng. Build/dev Vercel và Atlas ping phải đạt thật trước khi đánh dấu P01-04 DONE. Evidence và giới hạn audit CLI ở [PLATFORM_CHECK](docs/workflow/PLATFORM_CHECK.md).

Đọc [AGENTS.md](AGENTS.md) và [STATUS](docs/workflow/STATUS.md), giao một task hoặc một phase. Với phase, thực hiện từng task theo dependency, cập nhật checkpoint, dừng ở cuối phase hoặc khi bị chặn; không bỏ qua kiểm thử bắt buộc. Quy tắc phase trong AGENTS được ưu tiên so với hướng dẫn task đơn lẻ trong các tài liệu cũ.

Harness tự động cho 3D phase 2: xem [hướng dẫn Task Runner](scripts/task-harness/README.md). Mặc định chỉ dry-run; `-Run` mới mở các session Codex độc lập, chạy gate và cập nhật checkpoint.

## Chạy thử tài khoản và thực hành đã lưu

Trên cluster Atlas development hiện có, URI phải dùng path `/biolab_dev` (giữ nguyên host/credential, đổi riêng tên DB từ URI được cấp). Cấp `MONGODB_URI`, `MONGODB_DB_NAME=biolab_dev`, `BIOLAB_ENV=development`, `BIOLAB_PERSISTENCE_ENABLED=true` và `SECRET_KEY` cố định qua Environment Variables; không đặt URI/key trên command line hoặc Git. PowerShell có thể nhập ẩn bằng `Read-Host -AsSecureString`, chuyển vào biến môi trường bằng `System.Net.NetworkCredential`; không in giá trị. Không tự nạp `.env`.

Từ thư mục gốc, chạy `python -m scripts.create_indexes`, `python -m scripts.seed_database` nếu môi trường development chưa được khởi tạo, rồi `python -m flask --app app run`. Bốn collections đã khởi tạo ở phiên Phase 3 nên seed lại cùng canonical chỉ no-op. Sau restart phải cấp lại cùng SECRET_KEY để giữ cookie hợp lệ; key không được sinh tự động trong ứng dụng.

Mở `/#/register`, tạo tài khoản học sinh giả danh, chọn thí nghiệm để tạo lượt mới. Trang `/#/student` có lịch sử/filter/phân trang; link Tiếp tục/Xem kết quả dùng `/#/lab/<slug>/attempt/<24hex-id>`. Reload lấy snapshot server, không gửi lại action cũ. Hoàn thành xem điểm quy trình `max(0,100−5×số lỗi quy trình)`; malformed/replay không phạt điểm. Lượt completed chỉ xem; Tạo lượt thực hành mới giữ lịch sử cũ.

Nếu action timeout/lỗi mạng, dùng nút thử lại để gửi đúng seq/action đang chờ; khi409 UI lấy trạng thái mới và chờ chọn thao tác tiếp. Nếu tạo lượt mới chưa xác nhận, kiểm tra lịch sử trước khi tạo tiếp; client không tự retry POST tạo attempt. Guest không gửi attempt API và không nhập lịch sử guest sau đăng nhập. Giáo viên dùng CLI ở trên, có trang vai trò riêng; các chức năng LMS vẫn DEFERRED theo định hướng Phase 4 mới.

Kiểm thử đầy đủ Atlas: `python -m pytest tests/python --atlas-integration -q -p no:cacheprovider --basetemp=.cache/pytest-<fresh-run>`. Cấp BIOLAB_TEST_* và D23 local opt-in nếu dùng ngoại lệ đã duyệt. `npm test`, `npm run build:vendor`; browser chạy `node tests/e2e/run-phase02.mjs`, `node tests/e2e/auth.mjs`, `node tests/e2e/phase03.mjs` theo môi trường test mô tả trong evidence. Chưa nghiệm thu Vercel, shared rate-limit/multi-instance hay nội dung dùng với lớp thật.

Prompt khởi động:

```text
Thực hiện Phase 01 gồm P01-01 đến P01-04 trong docs/tasks/.
Tuân thủ AGENTS.md; đọc STATUS.md, HANDOFF.md trong docs/workflow và chỉ các tài liệu được task chỉ định.
Kiểm tra dependency, triển khai và kiểm thử lần lượt, cập nhật STATUS/HANDOFF mỗi checkpoint. Không sang phase khác, commit/push hoặc deploy thật.
```

## Lộ trình và trạng thái tài liệu

Phase 4 đã thay bằng 8 task mở rộng lab; các phase khác chưa được giao trong phiên này, LLM/Mendel vẫn OPTIONAL. Trạng thái thực tế và integration gate ở [STATUS](docs/workflow/STATUS.md). [DOC-ARCH-01](docs/tasks/DOC-ARCH-01-architecture-docs.md) đã hoàn thành riêng về tài liệu. [P01-04](docs/tasks/P01-04-platform-probe.md) kiểm chứng Vercel/Atlas sớm; [P03-01a](docs/tasks/P03-01a-schema-index-seed.md) schema/index/seed; [P03-01b](docs/tasks/P03-01b-repositories.md) repositories. [P06-02](docs/tasks/P06-02-vercel-deployment.md) kiểm tra deployment và Atlas persistence.

Cây mục tiêu ở spec kiến trúc được tạo dần theo task. Thư mục ban đầu chưa có Git metadata; phiên triển khai này không tự tạo remote, commit hoặc push.

Danh sách file thay đổi, thiết kế và kết quả kiểm tra: [báo cáo DOC-ARCH-01](docs/workflow/DOC_ARCH_VALIDATION.md).

## Tài liệu

- [Báo cáo đề xuất dự án](docs/specs/00-PROJECT_REPORT.md) — mục tiêu, thực trạng, chức năng, công nghệ, lộ trình.
- [Yêu cầu sản phẩm](docs/specs/01-PRODUCT_REQUIREMENTS.md) — phạm vi, vai trò, nghiệm thu.
- [Kiến trúc kỹ thuật](docs/specs/02-ARCHITECTURE.md) — cấu trúc repo, phân lớp và công cụ.
- [Hợp đồng simulation](docs/specs/03-SIMULATION_CONTRACT.md) — luật chung, trạng thái, action, chấm điểm.
- [Thí nghiệm](docs/specs/experiments/README.md) — từng đặc tả nhỏ, không cần đọc toàn bộ.
- [Cơ sở dữ liệu](docs/specs/04-DATABASE.md) — 10 collections, BSON validators, indexes, ACL và transaction.
- [API nền tảng](docs/specs/05-API_CORE.md) và [API giáo dục](docs/specs/06-API_EDUCATION.md).
- [3D và trợ lý](docs/specs/07-EXTENSIONS.md), [kiểm thử, an toàn, triển khai](docs/specs/08-QUALITY_DEPLOYMENT.md).
- [Quyết định ban đầu](docs/workflow/DECISIONS.md), [chỉ mục nhiệm vụ](docs/workflow/ROADMAP.md), [trạng thái](docs/workflow/STATUS.md), [bàn giao](docs/workflow/HANDOFF.md).

Không sao chép mã, dữ liệu, tài nguyên hay thương hiệu từ SmartBio360 khi chưa có quyền sử dụng. Link tham khảo ý tưởng: https://github.com/luuhoangphuong06-jpg/smartbio360.
