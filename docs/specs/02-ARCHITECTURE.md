# Kiến trúc kỹ thuật

## A. Kiến trúc tổng thể

BioLab dùng HTML/CSS/JavaScript ES modules, Python Flask, MongoDB Atlas qua PyMongo. Frontend và backend cùng origin trên Vercel. Browser gọi REST API /api/*; chỉ backend kết nối Atlas. Giữ FSM + rule-based deterministic, không đổi luật/điểm của ba thí nghiệm MVP.

```mermaid
flowchart TD
 U[Student / Teacher] --> B[Web Browser]
 B --> V[Vercel]
 V --> F[HTML / CSS / JS từ public]
 F -->|Guest| L[JS reducer / LocalTransport]
 F -->|REST API cùng origin| A[Flask Function / routes]
 A --> S[Business services / Python reducer]
 S --> R[Repositories / PyMongo]
 R --> D[(MongoDB Atlas)]
 S --> H[Rule-based assistant]
 H -. optional .-> M[LLM API]
```

Vercel phục vụ public/** qua CDN: public/index.html ở /, public/css/styles.css ở /css/styles.css, public/js/app.js ở /js/app.js. Không có prefix /public hoặc /static trong URL. API không bị rewrite sang SPA. Hash router giữ #/, #/experiments, #/lab/<experiment-slug>, #/login, #/student, #/teacher, #/models/plant-cell; unknown hash có lỗi thân thiện.

- Phase 01: root entrypoint + factory, static/catalog JSON; P01-04 kiểm chứng Vercel/Atlas sớm bằng môi trường riêng. Không persistence nghiệp vụ.
- Phase 02: JS reducer + LocalTransport cho guest; JSON là nguồn nội dung canonical.
- Phase 03: connection manager, validators/index/seed, repositories; Python parity, auth/attempts/HttpTransport.
- Phase 04–06: giáo dục, 3D/AI, hardening và cấu hình Vercel. Không chạy seed/migration tự động ở request/startup/build.

## B. Cấu trúc repo đích

Đây là cấu trúc mục tiêu, chưa phải file đã tồn tại. Tạo theo task; task tài liệu không tạo/move code.

```text
biolab/
  AGENTS.md
  README.md
  app.py                       # from backend.app import create_app; app = create_app()
  public/
    index.html
    css/styles.css
    js/
      app.js
      router.js
      api.js
      auth.js
      catalog.js
      lab.js
      quiz.js
      student.js
      teacher.js
      report.js
      assistant.js
      models/plant-cell.js
      simulation/
        engine.js
        local-transport.js
        http-transport.js
        microscope.js
        photosynthesis.js
        germination.js
        genetics.js            # chỉ khi optional được duyệt
      views/
        microscope-view.js
        photosynthesis-view.js
        germination-view.js
        genetics-view.js       # optional
    assets/
      images/
      models/
    vendor/                    # generated; gitignored, build trước deploy
  backend/
    __init__.py
    app.py                     # create_app(config=None), register routes
    config.py
    database.py                # MongoClient/pool, không queries nghiệp vụ
    routes/
      catalog.py
      auth.py
      experiment.py
      classroom.py
      report.py
      quiz.py
      teacher.py
      ai.py
    repositories/              # PyMongo queries + session injection
    services/
      grading.py
      ai_service.py
    validators/                # BSON collection schemas + input validation
    simulation/
      engine.py
      microscope.py
      photosynthesis.py
      germination.py
  data/
    experiments.json           # canonical metadata; không static
    questions.json             # answer keys, chỉ backend/seed
  scripts/
    build-vendor.mjs
    seed_database.py
    create_indexes.py          # tạo collection/validator/index có kiểm soát
  tests/
    fixtures/simulation/
    js/
    python/
    e2e/
  docs/
    specs/
    tasks/
    workflow/
  requirements.txt
  requirements-dev.txt
  package.json
  package-lock.json
  vercel.json
  .env.example
  .gitignore
```

Root app.py là entrypoint WSGI được Vercel nhận diện, export duy nhất app. backend/app.py chứa factory để local/CLI/test dùng lại; không tạo app/client thứ hai ngầm. vercel.json dành cho build/vendor, headers, function settings cần thiết; không dùng cấu hình runtime khác hoặc catch-all rewrite che API/static.

## C. Ranh giới module

- app.js/router.js quản lý navigation; api.js HTTP same-origin, CSRF, serialize IDs/lỗi, không scoring.
- lab.js/controller chỉ một action đang gửi, nhận snapshot transport; simulation/ thuần, views/ render và phát action. Không gọi HTTP trong reducer.
- routes xác thực input/role, gọi services; services kiểm tra ownership/quy tắc/version, chấm điểm bằng Python reducer. repositories nhận ObjectId/scalar đã validate, query bằng filter do server xây dựng và projection whitelist. database.py quản lý client/config/session; không chứa queries theo user/classroom.
- validators/ mô tả schema collection và input; không dùng ORM. Không chuyển thẳng JSON client thành MongoDB filter/update.
- backend/simulation mirror v1; JS/Python dùng cùng fixture, không chạy JS trong Flask.
- data/experiments.json seed theo slug/version; trước P03 catalog đọc JSON, sau P03-01b đọc projection qua repository. questions.json không được bundle/static.
- Module scope giữ MongoClient lazy theo cấu hình trong mỗi instance, thread-safe; session/transaction riêng mỗi request. Không close client ở teardown request, không ping/seed khi import. Không phụ thuộc global RAM để lưu tiến độ/quyền/rate-limit authoritative.

## D. Tooling và giao diện

Baseline mục tiêu Python 3.12, Node.js 22/npm, Git, VS Code; kiểm tra runtime Vercel còn hỗ trợ khi bootstrap, pin các phiên bản thực sự test. Flask, Werkzeug (qua Flask), PyMongo kèm DNS support cho mongodb+srv ở P01-04, pytest dev. Không cần process server dài hạn trên Vercel. Node/npm chỉ tooling/test/vendor; không là backend.

npm type: module; npm test chạy node --test tests/js. npm run build:vendor dùng esbuild bundle vendor Chart.js/Three.js khi task cần; không bundle app, không CDN dependency. Commit lockfile; deploy dùng npm ci và build output public/vendor. Không dùng tài nguyên thiếu license.

UI tiếng Việt, app shell/cards/lab; drag/drop có chọn nguồn → chọn đích bằng click/chạm/bàn phím. SVG/Canvas/CSS Animation, Chart.js, Three.js/Blender theo task. Cleanup animation/listener/chart/WebGL khi rời view, reduced motion. Số liệu luôn ghi mô phỏng/minh họa.

## E. Local run và cấu hình

Lệnh mục tiêu sau bootstrap: tạo .venv, cài requirements.txt và requirements-dev.txt; npm ci khi đã có lockfile; npm run build:vendor khi có script. Local dùng python -m flask --app app run, API test bằng create_app(config). Adapter chỉ local phục vụ allowlist public/ từ đường dẫn tuyệt đối theo module; production dùng CDN, không dựa Flask static_folder. vercel dev dùng để kiểm chứng router/CDN gần cloud; Flask dev server không dùng production.

Các biến cấu hình (không hardcode URI/secret):

| Biến | Quy định |
|---|---|
| MONGODB_URI | URI Atlas server-side; bắt buộc khi bật persistence/probe, giữ TLS, không log |
| MONGODB_DB_NAME | Dev biolab_dev; test biolab_test_<run_id>; preview biolab_preview_<deployment_id>; production biolab. Không fallback production |
| SECRET_KEY | Ổn định giữa instances của cùng environment; bắt buộc khi auth, Preview/Production thiếu thì fail cấu hình |
| LLM_API_KEY | Optional; chỉ provider được duyệt ở P05-03; không xuống browser |
| BIOLAB_ENV | development / testing / preview / production; mặc định development local, Vercel map rõ theo environment |
| BIOLAB_LLM_ENABLED | false mặc định, bật phải có phê duyệt/provider/key |

.env.example mục tiêu có MONGODB_URI=, MONGODB_DB_NAME=biolab_dev, SECRET_KEY=, LLM_API_KEY=; chỉ mô tả tại đây, chưa tạo file. .env không commit; nạp env PowerShell/Linux hoặc Vercel Environment Variables, không tự thêm dotenv dependency. Test inject config/client, dùng DB riêng, secret fixture riêng; không tự sinh secret khác nhau mỗi cold start.

Database logic tên biolab; phân tách bằng cả credentials/network/database name, không chỉ cờ môi trường. Bootstrap/catalog/local guest chạy không DB; chỉ persistence routes trả 503 khi DB unavailable (health liveness vẫn 200). Sai cấu hình bắt buộc fail sớm; timeout/network không tiết lộ URI. MongoClient pool nhỏ có giới hạn, timeout server selection/connect/socket dưới request budget; đo khi nhiều instance, không tạo client theo request hoặc background thread nghiệp vụ.

Atlas Network Access, production guard, backup, serverless limits và kiểm chứng routing: xem 08-QUALITY_DEPLOYMENT.md C/E; schema/atomicity: 04-DATABASE.md A/D. Nguồn kiến trúc: [Vercel Flask](https://vercel.com/docs/frameworks/backend/flask), đã kiểm tra 2026-11-29; P01-04/P06-02 vẫn phải chạy smoke thật.
