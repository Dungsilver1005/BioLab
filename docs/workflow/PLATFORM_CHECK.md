# PLATFORM_CHECK — P01-04

Ngày kiểm chứng: 2026-11-29. **Trạng thái: BLOCKED — Atlas đã PASS; còn Vercel build/dev và routing smoke.** P01-01/P01-02/P01-03 đã đạt kiểm thử local. Người dùng xác nhận chưa có project Vercel và yêu cầu giữ phần này bị chặn; không tạo project hoặc deploy để vượt gate.

## Runtime và cấu hình

| Thành phần | Phiên bản / kết quả |
|---|---|
| Git | 2.50.1.windows.1; thư mục chưa có .git, không init remote/commit/push |
| Python | 3.12.13; venv riêng .venv từ runtime có sẵn |
| Flask / Werkzeug | 3.1.3 / 3.1.9 |
| pytest | 9.2.0 |
| Node / npm | 24.19.0 / 11.17.0; dùng npm.cmd do execution policy PowerShell |
| PyMongo / DNS | 4.20.2 / dnspython 2.8.0; pip check PASS |
| Vercel CLI | 68.0.0 (native), devDependency pin + package-lock.json |
| Browser | Chrome headless, Playwright 1.60.0 có sẵn; không thêm npm dependency browser cho app |

PyMongo hiện hành không còn extra `[srv]`; metadata PyPI xác nhận dnspython là dependency bắt buộc. Pin trực tiếp cả hai phiên bản để đáp ứng DNS SRV mà không dùng extra đã bỏ. Dependency lookup/install đã chạy qua PyPI/npm; không thay stack, không gọi Atlas khi import/startup/build.

## Kiểm thử thực tế

| Lệnh / kiểm tra | Kết quả |
|---|---|
| .venv/Scripts/python.exe -m pytest tests/python/test_platform_probe.py -q | PASS: 21 tests; đã chạy lại sau khi nhận credential |
| .venv/Scripts/python.exe -m pytest -q | PASS: 59 tests; đã chạy lại trong phiên kiểm chứng Atlas |
| npm.cmd test | PASS: 7 tests; đã chạy lại trong phiên kiểm chứng Atlas |
| .venv/Scripts/python.exe -m pip check | PASS: no broken requirements |
| npm.cmd ci --ignore-scripts --offline --no-audit | PASS sau khi cấp quyền đọc npm cache ngoài workspace; lockfile tái lập được |
| node tests/e2e/phase01.mjs | PASS trên Flask local, desktop/mobile/keyboard/console; chi tiết tests/e2e/phase01.md |
| Flask local HTTP smoke | PASS: /, /css/styles.css, /js/app.js, /js/router.js, /api/health, /api/experiments → 200; catalog có 3 records |
| Flask private/unknown smoke | PASS: /app.py, /backend/database.py, /.env, /data/experiments.json, traversal, unknown catalog ID → 404 |
| vercel --version | PASS: 68.0.0 (native) |
| vercel build | ATTEMPTED, BLOCKED: ban đầu sandbox không ghi được global config; retry bằng --global-config .cache/vercel-cli trả project_settings_required, exit 1 |
| vercel dev --listen 127.0.0.1:3000 | ATTEMPTED, BLOCKED: retry cùng local global-config trả no existing credentials, exit 1 |
| HTTP smoke qua Vercel dev | NOT RUN: server Vercel chưa khởi động được |
| Harness Python gọi probe_atlas(config) bằng URI qua getpass | PASS: ATLAS_PING_OK, exit 0; credential chỉ trong bộ nhớ, không lưu env/file |
| Atlas development ping qua mạng | PASS thật bằng PyMongo/TLS trên biolab_dev; chỉ command ping, không ghi dữ liệu |
| Client reuse trong phiên ping thật | PASS: hai lần get_probe_client(config) trả cùng object (client_reused=true) |
| Vercel remote preview/deployment | NOT RUN: không nằm trong yêu cầu, dành gate P06-02 |

CLI build/dev đã chạy lại bằng CI=1, VERCEL_TELEMETRY_DISABLED=1, stdin đóng và timeout 25 giây; vẫn trả project_settings_required/no existing credentials, exit 1. Không dùng --yes tự tạo/link project, không login tự động hoặc deploy. Chưa có project link/credential Vercel trong môi trường; người dùng xác nhận chưa có project và yêu cầu giữ BLOCKED.

Atlas: người dùng cấp credential để tiếp tục P01-04. Harness nhận URI bằng input ẩn getpass, giữ nguyên credential/cluster và đổi riêng database path thành biolab_dev trong bộ nhớ để tuân thủ guard development. Probe gốc được gọi với BIOLAB_ENV=development, MONGODB_DB_NAME=biolab_dev. Kết quả ATLAS_PING_OK và client_reused=true; không sửa guard/contract, không tạo collection, không seed/index/ghi nghiệp vụ hoặc đổi network allowlist. Không ghi URI, host, username, mật khẩu vào source/tài liệu/log; không lưu credential trên máy. Environment Variables lâu dài vẫn do người dùng tự cấu hình khi cần.

Rà cuối: 33 file source/config/test/tài liệu đọc UTF-8 hợp lệ; JSON, Markdown fences/relative links, whitespace và Python syntax đạt; runtime/public không chứa URI DB hoặc API key literal. Bốn file có sẵn được đối chiếu snapshot bằng git diff --no-index --check sau chuẩn hóa UTF-8/LF, không có diagnostics whitespace. HANDOFF 21 dòng. Repo chưa có .git nên git status không chạy được; không coi đó là repo diff PASS.

## Probe và bảo vệ dữ liệu

Probe chỉ chấp nhận BIOLAB_ENV=development và database biolab_dev hoặc biolab_dev_<suffix>. URI phải là Atlas SRV, không cho TLS insecure/certificate bypass hoặc database production trong path. Không gọi seed/index, không ghi nghiệp vụ; chỉ client[development_database].command("ping").

MongoClient lazy, reuse theo URI trong process, có khóa lúc khởi tạo; pool tối đa 5, minPoolSize 0, selection/connect/socket timeout 4/3/4 giây, operation timeout 6 giây. Không close mỗi probe/request. Test concurrency xác nhận 24 lần lấy client chỉ tạo một pool. Mock test chỉ xác minh cấu hình/hành vi, không thay thế ping Atlas thật.

Lỗi probe trả code/message cố định, không host/DSN/password; test kiểm tra scrub cả exception chứa URI fixture. App startup, health và catalog không tạo MongoClient. Không có route API để người dùng kích hoạt probe tùy ý.

## Native Flask/Vercel

Root app.py export app từ backend factory; static_folder=None. Local adapter chỉ mở allowlist public; khi VERCEL được đặt, adapter tắt. vercel.json dùng framework flask, native entrypoint app.py, maxDuration 10, headers CDN và API no-store; không builds/routes/rewrites catch-all, không API forwarding layer. Không seed hoặc DB ping trong build/cold start. public/index.html dùng /css và /js, hash router không rewrite API.

Đã đối chiếu [Vercel Flask](https://vercel.com/docs/frameworks/backend/flask), [Python runtime](https://vercel.com/docs/functions/runtimes/python), [CLI build](https://vercel.com/docs/cli/build), [CLI pull](https://vercel.com/docs/cli/pull) và [PyMongo chính thức](https://github.com/mongodb/mongo-python-driver). Nguồn xác nhận native app.py, public CDN, Python 3.12 và việc build/dev cần project settings. Cấu hình vẫn phải được kiểm chứng bằng build/dev thật sau khi có link/login.

## Dependency audit

`npm audit --omit=dev --json`: 0 vulnerabilities. JavaScript ứng dụng không có dependency runtime. `npm audit --json` tại lần kiểm tra cuối: 38 advisories trong cây dev Vercel CLI (16 moderate, 21 high, 1 critical, tar). Đây là cảnh báo thực tế chưa xử lý của công cụ dev, không phải PASS bảo mật toàn repo.

Đã thử CLI 65.2.0 theo đề xuất downgrade của audit; không loại bỏ critical và vẫn có nhiều advisories. Giữ lại CLI hiện hành 68.0.0 đã chạy kiểm tra version/build/dev. Không tự chạy audit fix --force, override dependency hoặc thêm framework; cần rà lại CLI/advisories trước khi dùng cho deployment. Không claim production-ready.

## Điều kiện tiếp tục P01-04

1. Atlas ping/reuse gate đã PASS trong phiên này. Khi cần dùng lại credential, cấu hình an toàn qua Environment Variables; không lưu URI vào Git/log và không mở rộng network allowlist.
2. Chờ người dùng có project Vercel và cho tiếp tục. Sau đó login/link project, pull settings development theo README; dùng cùng global-config nếu chọn cache local. Hiện người dùng yêu cầu giữ phần này BLOCKED; không tự tạo cloud resource.
3. Chạy vercel build và vercel dev; smoke /, CSS/JS, health/catalog, unknown/private/traversal paths trên cổng Vercel. Ghi evidence và regression; không deploy.
4. Chỉ khi toàn bộ gate đạt mới chuyển P01-04 DONE và P02-01 READY. Phiên này không triển khai Phase 02.
