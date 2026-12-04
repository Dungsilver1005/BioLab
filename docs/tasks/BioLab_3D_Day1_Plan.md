# BioLab 3D - Ho so ngay 1 (ban doc tong hop)

> Bản đọc tổng hợp để duyệt nội dung. Khi giao việc cho Agent, dùng bộ ZIP có từng file riêng và các đường dẫn được chỉ định bên dưới; không copy bản tổng hợp cùng bộ ZIP vào repo.

<!-- README.md -->

# BioLab 3D — Ngày 1: Nền tảng mô phỏng tương tác

**Phiên bản tài liệu:** 1.0 — 03/12/2026  
**Repository:** [Dungsilver1005/BioLab](https://github.com/Dungsilver1005/BioLab)  
**Nhánh đích:** `feature/3d-lab`  
**Phạm vi được duyệt:** Phương án 2, ngày 1/3; không gian thí nghiệm 3D trên bàn thực hành, không phải trò chơi đi lại tự do.  
**Trạng thái ban đầu:** Chưa thực hiện; từng phase cần được người dùng giao riêng.

## 1. Mục tiêu và định nghĩa hoàn thành

Kết thúc ngày 1, BioLab có một nền tảng Three.js có thể tái sử dụng, bàn thực hành và dụng cụ 3D cho thí nghiệm `onion-epidermis` (quan sát tế bào biểu bì hành), camera xoay/zoom/reset, chế độ xem trước 3D trong giao diện lab và fallback về 2D. Phiên bản 2D và 10 thí nghiệm hiện có vẫn hoạt động.

**Ngày 1 chỉ là nền tảng và xem trước:** người dùng chưa thực hiện quy trình thí nghiệm bằng 3D, chưa kéo thả vật thể 3D, chưa chấm điểm 3D. Không được trình bày chế độ này như thí nghiệm 3D hoàn chỉnh. Ngày 2 mới làm tương tác + adapter action; ngày 3 mới hoàn thiện, kiểm thử persistence và triển khai Preview khi được cho phép.

## 2. Căn cứ kỹ thuật và các giới hạn

Các tài liệu công khai đã đối chiếu (03/12/2026):
- [README của BioLab](https://github.com/Dungsilver1005/BioLab/blob/main/README.md): web JavaScript ES modules thuần, static trong `public/`, Flask API, MongoDB Atlas, 10 lab. Build vendor với esbuild; guest có thể dùng offline.
- [AGENTS.md](https://github.com/Dungsilver1005/BioLab/blob/main/AGENTS.md): làm đúng phạm vi được giao, cập nhật STATUS/HANDOFF, không commit/push/deploy khi chưa được yêu cầu.
- [package.json](https://github.com/Dungsilver1005/BioLab/blob/main/package.json), [build-vendor.mjs](https://github.com/Dungsilver1005/BioLab/blob/main/scripts/build-vendor.mjs): quy trình npm và vendor hiện có.
- [07-EXTENSIONS.md](https://github.com/Dungsilver1005/BioLab/blob/main/docs/specs/07-EXTENSIONS.md): P05-01 hiện mô tả viewer tế bào thực vật riêng. Đó không phải lab hành 3D; **không thay thế, khôi phục task đã bị xóa, đóng DONE hay thực hiện P05-01 trong ngày 1**. ID `3D-D1-Pxx` là ID bổ sung, không phải Phase 5 cũ.
- [STATUS.md](https://github.com/Dungsilver1005/BioLab/blob/main/docs/workflow/STATUS.md), [HANDOFF.md](https://github.com/Dungsilver1005/BioLab/blob/main/docs/workflow/HANDOFF.md): tình trạng nguồn công khai, P04-08 đã được ghi DONE, P01-04 vẫn BLOCKED trong docs. Người dùng đã báo deploy chạy; không coi lời báo đó là bằng chứng đóng gate cũ. Kiểm tra trạng thái local thực tế trước khi sửa.

Tài liệu này là đặc tả bổ sung cho nhánh mới do người dùng duyệt. Không thay thế hợp đồng API, state, grading, bảo mật, deployment hoặc các quyết định đã chốt. Nếu có mâu thuẫn hợp đồng, báo BLOCKED và đề xuất thay đổi, không tự sửa specs/DECISIONS để hợp thức hóa. Đường dẫn module mới bên dưới là đề xuất, agent phải xác nhận điểm tích hợp trong repo local.

Tham khảo kỹ thuật chính thức khi cần: [Three.js installation](https://threejs.org/manual/en/installation.html), [OrbitControls](https://threejs.org/docs/#examples/en/controls/OrbitControls), [cleanup](https://threejs.org/manual/en/cleanup.html), [esbuild](https://esbuild.github.io/api/). Không tải asset từ các nguồn không rõ giấy phép.

## 3. Roadmap và thời lượng dự kiến

| ID | Công việc | Phụ thuộc | Dự kiến |
|---|---|---|---:|
| 3D-D1-P01 | Audit repo, tạo nhánh, baseline test | Người dùng giao P01 | 45 phút |
| 3D-D1-P02 | Tích hợp Three.js vào pipeline vendor | P01 DONE | 45 phút |
| 3D-D1-P03 | Xây dựng Scene Engine + camera/lighting | P02 DONE | 75 phút |
| 3D-D1-P04 | Bàn thực hành + thư viện dụng cụ 3D | P03 DONE | 120 phút |
| 3D-D1-P05 | Tích hợp chế độ 2D/3D, lifecycle, fallback | P04 DONE | 75 phút |
| 3D-D1-P05X | Mở rộng preview 3D đủ 10 lab (user giao 2026-12-04) | P05 DONE | Theo gate bổ sung |
| 3D-D1-P06 | Regression, browser QA, bàn giao ngày 1, đủ 10 lab | P05 và P05X DONE | 45 phút |

Tổng dự kiến 405 phút (6 giờ 45 phút), thêm 45 phút dự phòng = 7 giờ 30 phút. Đây là ước tính, không phải deadline buộc agent bỏ test. Mỗi phase chỉ chuyển DONE khi đạt AC. Nếu thiếu công cụ/thời gian thì báo BLOCKED hoặc IN_PROGRESS chính xác.

## 4. Kiến trúc mục tiêu

```mermaid
flowchart TD
    U[Hoc sinh] --> V[Lab view hien co]
    V --> M[Chon che do]
    M -->|Mac dinh| A[2D view hien co]
    M -->|Xem truoc| B[3D view adapter]
    B --> C[Scene Engine]
    C --> D[Camera / OrbitControls / Lighting]
    C --> E[Workbench / Tool factories]
    B -.->|WebGL loi| A
    A --> F[Experiment logic hien co]
    F --> G[Flask API]
    G --> H[MongoDB Atlas]
```

Trong ngày 1, 3D **không gọi action/attempt API, không thay đổi canonical state**; luồng 2D đang hoạt động tiếp tục đi qua engine/Flask như trước. Ngày 2 sẽ bổ sung adapter ánh xạ interaction 3D thành action hợp lệ của reducer sẵn có.

Cấu trúc đề xuất (tên có thể điều chỉnh theo convention local, ghi mapping trong EVIDENCE):

```text
public/
  vendor/                         # generated, theo convention hiện tại
    chart.js                      # giữ nguyên build/API
    three.js                      # bundle nội bộ, ESM
  js/
    simulation3d/
      core/
        scene-engine.js           # lifecycle, camera, renderer, lighting
      assets/
        lab-tools.js              # factories các vật thể dùng chung
        asset-manifest.js         # ID, metadata, provenance
      experiments/
        onion-workbench.js        # bố trí bàn và dụng cụ theo lab
      views/
        lab3d-view.js             # mount/unmount, UI điều khiển
      vendor/                     # entry ESM nếu cần, không chứa node_modules
  css/                            # CSS theo cấu trúc repo đang dùng
scripts/build-vendor.mjs          # bổ sung bundle, giữ Chart.js
tests/js/                        # node --test theo convention hiện có
tests/e2e/                       # Playwright, theo harness hiện có
docs/tasks/3d-day1/              # bộ docs này + EVIDENCE
```

Hợp đồng nội bộ định hướng: `createSceneEngine(container, options)` trả về `scene`, `camera`, `mountContent(root)`, `resize()`, `resetCamera()`, `dispose()`; `createOnionWorkbench()` trả `root` (THREE.Group) và registry ID ổn định của dụng cụ. Đây không phải API backend. Có thể đổi tên để phù hợp repo, nhưng phải giữ ranh giới và ownership rõ ràng.

## 5. Quy tắc chung cho Agent (áp dụng tất cả phase)

1. Đọc `AGENTS.md`, STATUS/HANDOFF hiện hành, README này và đúng một file phase được giao. Không tự triển khai phase khác, P05-01 cũ, assistant, LMS, hoặc ngày 2–3. Trong phase đã giao, tự làm các task con theo dependency; cuối phase dừng để người dùng duyệt.
2. Kiểm tra `git status --short`, `git branch --show-current`, diff liên quan; bảo toàn mọi thay đổi ngoài scope. Sau P01, mọi chỉnh sửa chỉ trên `feature/3d-lab`. Không dùng `git reset --hard`, `git clean`, force-push, stash/checkout đè hoặc khôi phục file bị người dùng xóa. Nếu phát hiện nhánh sai hoặc xung đột thì dừng an toàn.
3. Không tự commit, push, merge, tạo PR, deploy Vercel hoặc sửa production. Các thao tác Git đọc/fetch/tạo/switch nhánh trong P01 được phép khi người dùng giao P01; commit/push là thao tác riêng do người dùng yêu cầu. Không chuyển nhánh ở phase sau.
4. Giữ nguyên Flask/MongoDB, API, reducers, schema, seed, fixtures và cơ chế chấm điểm. Chỉ sửa adapter UI, static whitelist nếu thực sự cần để phục vụ file mới, build/test và docs trong scope. Không React, Next.js, Unity, physics engine, CDN, npm framework mới. Dependency mới duy nhất dự kiến là `three` pin exact + lockfile, ưu tiên devDependency như Chart.js vì được bundle thành static vendor. Không thêm runtime loader nếu chưa dùng GLB.
5. Không kết nối hay ghi Atlas thật trong ngày 1, không migration/seed/index, không sửa `.env`, secret, quyền Atlas hay Vercel env. Dùng server offline với persistence disabled và không có credential thật trong process test. Không log URI/key, không commit `.env` hoặc `node_modules`. Báo rõ skip Atlas có chủ đích; không nhận nghiệm thu persistence ngày 1.
6. UI tiếng Việt, mã/ID tiếng Anh, UTF-8; 2D mặc định; 3D chỉ mở cho `onion-epidermis`. Nếu WebGL/asset thất bại, người dùng vẫn thực hành 2D. Không gọi CDN hoặc thêm tracker. Tài nguyên 3D tự tạo bằng primitive geometry, rõ nguồn gốc, không yêu cầu Blender.
7. Mỗi phase: cập nhật trạng thái thật vào `docs/workflow/STATUS.md` (chỉ các hàng ID mới), HANDOFF ngắn theo AGENTS và ghi lệnh/test/evidence vào `EVIDENCE.md`. DONE = tất cả AC và test bắt buộc thực sự PASS; SKIP không được ghi PASS. Nếu thiếu browser/WebGL, báo BLOCKED với evidence và phần còn làm được. Không giảm tiêu chí, sửa/xóa test để ép xanh. Không chạy tiếp phase phụ thuộc nếu phase trước chưa DONE.
8. Ưu tiên test mục tiêu, sau đó regression theo file phase; không tự chạy integration thật. Không đọc/dump toàn repo, lockfile, logs dài hoặc dữ liệu cá nhân. Kiểm tra diff, không sửa file không cần thiết.

## 6. Cách sử dụng bộ docs

Giải nén ZIP vào thư mục gốc repository BioLab, sao cho có `docs/tasks/3d-day1/README.md` và các file phase bên cạnh. Không ghi đè `AGENTS.md`, `STATUS.md` hoặc các specs cũ. Có thể chỉ copy thư mục `3d-day1` vào `docs/tasks/`.

Mỗi lần gửi cho Agent đúng một lệnh trong `PROMPTS.md` hoặc prompt có dạng:

> Thực hiện phase 3D-D1-P01 theo docs/tasks/3d-day1/README.md và docs/tasks/3d-day1/3D-D1-P01.md. Tuân thủ AGENTS.md, ghi evidence và dừng cuối phase. Không commit/push/deploy.

Chỉ giao phase tiếp theo khi đã xem kết quả và dependency DONE. Nếu phase chưa DONE, yêu cầu agent tiếp tục đúng phase đó, không giao phase mới.

## 7. Mẫu báo cáo cuối mỗi phase

```text
PHASE: 3D-D1-Pxx
STATUS: DONE / IN_PROGRESS / BLOCKED
BRANCH: ...
TASKS: ID | status | kết quả ngắn
FILES CHANGED: ...
TESTS: lệnh | PASS/FAIL/SKIP/NOT RUN | số lượng hoặc bằng chứng
AC: AC-... | PASS/FAIL/NOT RUN
BLOCKERS / LIMITATIONS: ...
LOCAL DEMO: URL và bước kiểm tra nếu có
NEXT: ID phase đủ điều kiện, chưa thực hiện
GIT: branch/status; chưa commit/push/merge/deploy
```

Mọi số test phải lấy từ lần chạy thực tế; không chép số PASS lịch sử. Kết thúc bằng việc dừng và chờ người dùng giao phase mới.


---

<!-- 3D-D1-P01.md -->

# 3D-D1-P01 — Audit repository, nhánh Git và baseline

**Thời lượng:** 45 phút (ước tính)  
**Phụ thuộc:** Người dùng giao phase này.  
**Phạm vi:** T01, T02 của ngày 1. Chưa viết code tính năng 3D.

## Mục tiêu

Tạo môi trường phát triển tách biệt từ phiên bản ổn định; hiểu chính xác kiến trúc lab hiện tại trước khi thêm Three.js; xác lập baseline test có thể đối chiếu.

## Công việc

### P01-T01 — Kiểm tra repo và tạo nhánh

- Xác định đang ở đúng repository BioLab, origin đúng repo người dùng, branch hiện tại, HEAD, local/remote status, các thay đổi chưa commit. Không in credential nhúng trong remote URL (redact nếu có).
- Chỉ tiếp tục nếu working tree sạch hoặc chỉ chứa bộ docs `docs/tasks/3d-day1/` mới được người dùng chép. Nếu có sửa đổi khác, đang rebase/merge hoặc branch không rõ, báo BLOCKED; không tự stash/reset.
- Fetch để xác định `origin/main`. Nếu `main` local khác remote do commit chưa push/diverge, không tự chọn bỏ commit; báo người dùng. Nếu chỉ behind và không có local commit riêng, được phép tạo nhánh mới từ `origin/main` mà không cần sửa local main.
- Nếu `feature/3d-lab` đã tồn tại, không tạo lại hoặc đè; xác minh lịch sử và trạng thái, dùng lại nếu đúng nhánh. Nếu chỉ tồn tại ở remote, tạo local tracking branch đúng remote sau khi kiểm tra. Khi có xung đột hoặc không fetch được, báo rõ và không giả định đang dùng bản mới nhất.

Lệnh tham khảo PowerShell (điều kiện phải kiểm tra trước khi chạy từng lệnh):

```powershell
git status --short
git branch --show-current
git fetch origin
git branch -a
git rev-list --left-right --count main...origin/main
git switch -c feature/3d-lab origin/main  # chỉ khi branch chưa có
# hoặc git switch feature/3d-lab khi branch local đúng đã tồn tại
# hoặc git switch --track origin/feature/3d-lab khi chỉ remote có
git branch --show-current
git rev-parse HEAD
git status --short
```

Không push ở phase này. Ghi commit gốc/branch vào EVIDENCE. Không cập nhật docs trước khi đã đứng trên branch feature.

### P01-T02 — Audit các điểm tích hợp

Đọc `AGENTS.md`, README, `package.json`, `scripts/build-vendor.mjs`, `vercel.json`, `docs/workflow/STATUS.md`, HANDOFF, mục 3D của `docs/specs/07-EXTENSIONS.md`; tìm các file thực sự liên quan với `rg` hoặc PowerShell tương đương.

Ghi mapping có **đường dẫn + symbol** trong EVIDENCE:
- App entry/router, hash route `/#/lab/onion-epidermis`, hàm mount/unmount và registry lab.
- View, CSS, state/reducer, danh sách dụng cụ, action/target IDs của lab hành; chỉ đọc để chuẩn bị, không đổi contract.
- Luồng guest/student, nơi tạo attempt và dispatch action; xác định cách không tạo attempt/API request mới khi đổi chế độ xem.
- Build vendor, chính sách generated files, static whitelist local và Vercel; đường dẫn URL cho JS/CSS.
- Test runner JS/Python, browser harness, cách khởi động offline và dừng server test.
- Trạng thái P04-08 và P01-04 thực tế; không sửa trạng thái task cũ. Nếu phát hiện mâu thuẫn với scope local 3D đã duyệt, nêu cụ thể và dừng phần bị chặn. Không suy diễn rằng deploy đã nghiệm thu.

Chốt sơ đồ module ngày 1 và phương án tích hợp 2D/3D (2D mặc định, không tạo attempt mới do chuyển chế độ). Nếu router không hỗ trợ phương án dự kiến, đề xuất cách view-only an toàn trong cùng lab; không refactor router toàn cục.

### P01-T03 — Baseline

Kiểm tra `node --version`, `npm.cmd --version`, Python 3.12 và môi trường `.venv` theo README. Tái sử dụng môi trường hợp lệ. Nếu chưa có, dùng lệnh cài local theo README, không cài global hoặc dịch vụ trả phí. Nếu policy mạng không cho cài, báo BLOCKED.

PowerShell từ repo root:

```powershell
npm.cmd ci
npm.cmd run build:vendor
npm.cmd test
.\.venv\Scripts\python.exe -m pytest tests/python -q -p no:cacheprovider
```

Chạy Python offline, không dùng `--atlas-integration`. Trước test xác nhận không có đường kết nối tới DB thật; áp dụng env isolation trong process test theo config repo, `BIOLAB_PERSISTENCE_ENABLED=false`, môi trường local hợp lệ, không truyền URI/secret. Không xóa env của người dùng trên máy; dùng process con/shell test cô lập. Nếu `npm ci` cần mạng mà không có quyền, báo lỗi thật.

Nếu browser harness có sẵn, chạy smoke guest lab hành trên server offline: thư viện mở được, thao tác 2D và feedback hoạt động. Dùng local port còn trống (ví dụ 5051), không đụng server đang chạy. Browser đầy đủ là gate của P06; P01 nếu thiếu browser ghi blocker cần giải quyết trước P03/P05/P06, không coi smoke đã PASS.

### P01-T04 — Đăng ký workflow

Trên branch feature, thêm đúng 6 hàng `3D-D1-P01` … `3D-D1-P06` vào STATUS, phụ thuộc nối tiếp và trỏ tới file phase tương ứng; ban đầu P01 IN_PROGRESS, P02–P06 TODO. Không thay dòng trạng thái cũ. Sau khi AC đạt, P01 DONE và P02 READY; nếu chưa đạt thì trạng thái đúng và P02 TODO. Cập nhật HANDOFF theo AGENTS, lưu mapping/test vào EVIDENCE.

## Acceptance criteria

- [ ] AC-01: Branch đang đứng là `feature/3d-lab`, commit gốc xác định được; không sửa remote hoặc mất dữ liệu người dùng.
- [ ] AC-02: Mapping các file/symbol nêu trên đủ để P02–P05 làm việc; xung đột spec (nếu có) được xử lý theo quy tắc chung.
- [ ] AC-03: Build vendor, JS tests và Python offline baseline chạy PASS; số PASS/SKIP ghi thực tế, Atlas skip có chủ đích. Nếu baseline fail, tìm nguyên nhân trong phạm vi audit, không sửa feature hoặc test để qua gate.
- [ ] AC-04: STATUS/HANDOFF/EVIDENCE được cập nhật đúng; không thay code nghiệp vụ, không commit/push/deploy.

## Kết thúc

Báo branch, base SHA, kết quả baseline và mapping trọng tâm. Dừng, chờ người dùng giao `3D-D1-P02`.


---

<!-- 3D-D1-P02.md -->

# 3D-D1-P02 — Tích hợp Three.js và pipeline vendor

**Thời lượng:** 45 phút  
**Phụ thuộc:** 3D-D1-P01 DONE; xác minh evidence và branch.  
**Phạm vi:** T03. Chỉ tích hợp thư viện, chưa xây dựng scene hoặc UI.

## Mục tiêu

Three.js được import dưới dạng ES module nội bộ cùng OrbitControls; tương thích cơ chế build static của BioLab, không CDN, không ảnh hưởng Chart.js.

## Công việc

### P02-T01 — Chọn và pin dependency

- Đối chiếu `package.json`, lockfile, version Node/esbuild và tài liệu chính thức. Chọn một phiên bản stable `three` tương thích, pin exact. Ghi version, lý do, license vào EVIDENCE; không tự nâng cấp dependency đang có.
- Nếu chưa có `three`, cài theo pattern vendor hiện tại (devDependency khi build tool tạo static bundle). Chỉ chạy lệnh sau khi thay `<VERSION>` bằng version đã xác minh:

```powershell
npm.cmd install --save-dev --save-exact three@<VERSION>
```

- Nếu đã có `three` hợp lệ, tái sử dụng. Không thêm physics engine, GSAP, loader phụ, React hoặc package quản lý asset. Không dùng npm audit fix tự động.

### P02-T02 — Tạo vendor bundle

- Bổ sung entry ESM cho `three` và `three/addons/controls/OrbitControls.js` bằng esbuild hiện có. Một bundle module duy nhất (ví dụ `public/vendor/three.js`) để core và addon dùng cùng một instance Three.js. Export namespace `THREE` cùng named `OrbitControls` (hoặc API tương đương rõ ràng). Không import npm bare specifier trực tiếp trong app chạy browser nếu không có cơ chế resolution.
- Giữ nguyên build Chart.js, file license của Chart.js và cách gọi `npm run build:vendor`. Cùng một lệnh phải sinh đủ hai bundle. Giữ target/browser convention hiện có nếu không có lý do thay đổi.
- Bảo toàn license và legal comments của Three.js; tạo/copy license vào đường dẫn phù hợp. Không tự commit generated vendor nếu repo đang ignore; xác minh clean build tạo được chúng.
- Kiểm tra whitelist static và Vercel build. Chỉ sửa whitelist nếu cần để phục vụ module/vendor, không mở toàn bộ filesystem; kiểm tra endpoint private vẫn 404/không lộ file. Không chỉnh cấu hình production hoặc deploy. Không thêm preload toàn cục Three.js.
- Đảm bảo build khi chạy lại không làm thay đổi lockfile ngoài dự kiến. Ghi kích thước bundle thực tế; mục tiêu mềm ưu tiên bundle nhỏ, không import toàn bộ examples. Không cam kết FPS/tốc độ từ bundle size.

### P02-T03 — Kiểm thử

```powershell
npm.cmd ci
npm.cmd run build:vendor
npm.cmd test
.\.venv\Scripts\python.exe -m pytest tests/python -q -p no:cacheprovider
```

Python offline như README chung. Kiểm tra local HTTP hoặc browser same-origin import vendor nếu harness sẵn có: `typeof THREE.Scene === 'function'`, `typeof OrbitControls === 'function'`, Chart vẫn import được. Có thể dùng `node --input-type=module` để smoke import bundle nếu bundle không phụ thuộc browser khi import. Node import không thay thế browser/WebGL gate ở P03.

## Acceptance criteria

- [ ] AC-01: `three` pin exact, lockfile cập nhật có chủ đích, license có thật; không dependency/framework ngoài scope.
- [ ] AC-02: `npm ci` và build vendor thành công từ lockfile, Chart.js vẫn hoạt động, vendor Three.js ESM nội bộ import được; không CDN/bare import chưa giải quyết.
- [ ] AC-03: JS/Python offline regression PASS, static whitelist không mở dữ liệu private. Không viết scene/UI feature ở phase này.
- [ ] AC-04: Ghi version, đường dẫn vendor, export contract, test và git diff; STATUS/HANDOFF/EVIDENCE cập nhật.

## Kết thúc

Báo version Three.js, bundle/API import và kết quả test. Dừng, chờ người dùng giao `3D-D1-P03`.


---

<!-- 3D-D1-P03.md -->

# 3D-D1-P03 — Xây dựng 3D Scene Engine

**Thời lượng:** 75 phút  
**Phụ thuộc:** 3D-D1-P02 DONE.  
**Phạm vi:** T04. Xây dựng core độc lập; chưa tích hợp vào lab người dùng, chưa dựng dụng cụ chi tiết.

## Mục tiêu

Một module 3D tái sử dụng có scene, camera, renderer, ánh sáng, OrbitControls, resize, reset, lifecycle và cleanup; kiểm chứng bằng cảnh primitive test.

## Công việc

### P03-T01 — Core và hợp đồng lifecycle

Tạo module (đề xuất `public/js/simulation3d/core/scene-engine.js`) import bundle từ P02. Hợp đồng tham khảo:

```js
const engine = createSceneEngine(container, options);
engine.mountContent(root); // root là Group/Object3D, ownership rõ ràng
engine.resetCamera();
engine.resize();
engine.dispose();
```

- `scene`: background sáng/trung tính, hệ tọa độ Y-up; kích thước đơn vị world nhất quán (mô hình minh họa, không phải phép đo thật).
- `PerspectiveCamera`: góc nhìn chéo xuống bàn, đặt target rõ ràng. `OrbitControls`: xoay, zoom, giới hạn khoảng cách/góc để không xuyên dưới bàn; reset camera/target về góc ban đầu. Touch cơ bản theo controls. Không làm raycast/drag object ở ngày 1.
- `WebGLRenderer`: canvas chỉ thuộc container của view; giới hạn pixel ratio, ví dụ `Math.min(devicePixelRatio, 2)`, kích thước theo container; resize giữ aspect, tránh 0x0 khi container ẩn.
- Ánh sáng đơn giản (hemisphere/ambient + directional), không bật hiệu ứng nặng. Chọn shadow đơn giản hoặc bỏ shadow nếu ảnh hưởng hiệu năng; không cần post-processing.
- Không phụ thuộc DOM của lab, router, HTTP, auth hoặc reducer. Không singleton global, không ghi DB, không tạo renderer khi import module.
- Có một render loop duy nhất mỗi instance (RAF hoặc setAnimationLoop), dừng khi unmount; ưu tiên tránh render khi view ẩn/tab background nếu phù hợp. Hạn chế event listener, không tạo mới geometry/material mỗi frame.

### P03-T02 — Cleanup và lỗi

- Cleanup idempotent: hủy RAF/animation loop, controls.dispose, resize observer/listener, context event listeners; dispose geometry/material/texture do engine sở hữu (dedupe bằng Set), renderer.dispose; xóa canvas do engine tạo. Nếu dùng tài nguyên share thì quản lý ownership/ref count rõ, không dispose tài nguyên view khác.
- Xử lý renderer init lỗi/no WebGL/context lost: trả lỗi có kiểm soát để P05 fallback; không crash app hoặc vòng lặp retry vô hạn. Khi init dở dang phải cleanup phần đã tạo. Không ép `forceContextLoss` trên context dùng chung.
- Không thay đổi DOM ngoài container. Nếu hai instance xuất hiện trong test, cleanup instance A không phá B.

### P03-T03 — Kiểm thử độc lập

- Tạo unit test cho lifecycle bằng dependency injection/mock vừa đủ theo convention Node `tests/js/*.test.js`, kiểm tra dispose idempotent, resize/reset, không khởi tạo canvas khi import; không mock hết để giả lập WebGL PASS.
- Dùng browser harness hiện có hoặc harness test-only trên same-origin Flask offline (ví dụ Playwright inject container và dynamic import module trong page). Không thêm route public demo vĩnh viễn. Render 1–3 primitive để kiểm tra camera/lighting; fixture chỉ dùng test.
- Browser thực: canvas kích thước dương, scene thấy vật thể (screenshot + kiểm tra), kéo chuột xoay camera, wheel zoom, reset, resize desktop/mobile; mount/dispose lặp ít nhất 3 lần, không canvas trùng, không uncaught error, không render sau dispose. Có thể instrument số RAF/listener do engine sở hữu trong test.
- Mô phỏng init renderer throw hoặc context lost bằng harness kiểm soát; kiểm tra cleanup và báo lỗi, không chỉ test happy path. Nếu WebGL không có ở runner, thử browser local được phép; nếu vẫn thiếu thì báo BLOCKED phần nghiệm thu WebGL, không tuyên bố DONE.

Lệnh tối thiểu:

```powershell
npm.cmd run build:vendor
npm.cmd test
```

Ghi lệnh browser thực tế và đường dẫn ảnh QA (thư mục `test-results/` theo repo). Không chạy production.

## Acceptance criteria

- [ ] AC-01: Core độc lập, có scene/camera/lighting/renderer/controls, render được primitive trong browser thật.
- [ ] AC-02: Xoay/zoom/reset/resize hoạt động; một canvas mỗi instance, view không chặn app ngoài container.
- [ ] AC-03: Mount/unmount >= 3 lần, dispose lặp an toàn, không loop/listener/canvas tồn dư theo test; lỗi WebGL xử lý có kiểm soát.
- [ ] AC-04: Unit + JS regression + browser smoke thực PASS; ghi evidence và cập nhật workflow. Chưa làm UI lab, interaction tool hoặc API adapter.

## Kết thúc

Báo API core, screenshot test, kết quả lifecycle. Dừng, chờ `3D-D1-P04`.


---

<!-- 3D-D1-P04.md -->

# 3D-D1-P04 — Thư viện dụng cụ và bàn thực hành 3D

**Thời lượng:** 120 phút  
**Phụ thuộc:** 3D-D1-P03 DONE.  
**Phạm vi:** T05, T06. Dựng cảnh minh họa lab hành; chưa thực hiện tương tác tool.

## Mục tiêu

Tạo thư viện procedural geometry tái sử dụng, bố trí dụng cụ nhận biết rõ trên bàn lab và đăng ký ID ổn định để ngày 2 có thể gắn interaction mà không dựng lại cảnh.

## Công việc

### P04-T01 — Chốt inventory theo lab hành hiện tại

Đọc mapping P01 và nội dung lab `onion-epidermis` đang có. So sánh tên dụng cụ và quy trình 2D, không thay action/target ID. ID model sau đây là đề xuất nội bộ, không phải action ID của backend.

| Model ID đề xuất | Vật thể | Cách tạo nhanh |
|---|---|---|
| `microscope` | Kính hiển vi | Group: đế, thân, bàn kính, ống kính, núm |
| `glass-slide` | Lam kính | Box mỏng, viền rõ |
| `cover-slip` | Lamen | Box/plane mỏng, nhỏ hơn lam |
| `tweezers` | Nhíp | Hai nhánh thuôn, đầu gắp |
| `dropper` | Ống nhỏ giọt | Cylinder, thân thuôn, đầu bóp |
| `onion-sample` | Mẫu hành/lớp biểu bì | Mô hình lớp/mảnh mẫu đơn giản |

Bàn thực hành là environment root, không phải dụng cụ có thể chọn. Nếu lab 2D có vật tư nước/thuốc nhuộm/đĩa chứa thiết yếu cho bước sau, thêm dạng primitive khi cần, ghi inventory thực tế. Không tự thêm hóa chất hoặc quy trình không có trong spec. Ống nghiệm chỉ thêm nếu thuộc inventory hoặc được ghi rõ là trang trí; không làm đầy bàn để đẹp.

### P04-T02 — Asset factories

- Module đề xuất `assets/lab-tools.js` export factory từng dụng cụ (ví dụ `createMicroscope`, `createGlassSlide`, `createCoverSlip`, `createTweezers`, `createDropper`, `createOnionSample`). Mỗi factory trả Group/Object3D mới; không thao tác DOM, không gắn event, không hardcode scene duy nhất.
- Tận dụng BoxGeometry/CylinderGeometry/SphereGeometry/ConeGeometry/ExtrudeGeometry đơn giản. Low-poly, màu nhất quán, kích thước tương đối dễ nhận biết, pivot/anchor đặt hợp lý, mặt bàn không xuyên vật thể. Lam kính và lamen phải phân biệt được; không làm kính trong suốt đến mức vô hình.
- Gắn ID ổn định ở root (`userData.assetId` hoặc cơ chế tương đương), label Việt trong registry, chuẩn bị anchor/pivot và `pickable` metadata nếu hữu ích. Mesh con chỉ là hình, ngày 2 mới xác định hit/raycast. Không dispatch action, không thêm schema mới.
- Manifest hoặc doc provenance: model ID, tên, factory, nguồn `procedural/self-authored`, license theo dự án, thông số tỷ lệ minh họa. Không tải GLB/texture từ internet, không yêu cầu Blender; không tạo `.blend` giả. GLB/Blender là mở rộng sau.
- Ownership: dùng tài nguyên riêng theo instance hoặc quản lý shared đúng contract P03. Không clone kiểu giữ chung material rồi dispose chéo. Không thêm file nhị phân nặng.

### P04-T03 — Workbench

- `experiments/onion-workbench.js` (đề xuất) tạo root group gồm mặt bàn, nền/phụ kiện tối giản và registry model. Sử dụng factory P04-T02, không chứa camera/renderer, không gọi Flask/MongoDB/reducer.
- Đặt microscope và dụng cụ có thứ tự gọn, đủ khoảng trống, toàn bộ nằm trong góc nhìn reset và trên mặt bàn. Registry trả `id -> object + label + metadata`, ID unique; chỉ root model được đăng ký.
- Màu sắc rõ trên nền sáng, phong cách giáo dục, không mô phỏng sinh học sai. Mẫu biểu bì củ hành thông thường không thể hiện lục lạp như mô hình tế bào thực vật khái quát. Ngày 1 chưa cần hiển thị ảnh qua kính hiển vi.
- Kết nối workbench với Scene Engine qua `mountContent(root)` trong harness test; không viết route/toggle production ở phase này.

### P04-T04 — Kiểm thử

- JS unit: factory trả object hợp lệ, ID unique/ổn định, mỗi lần tạo có instance riêng, registry đủ inventory, transform finite, bounding boxes nằm trên mặt bàn trong tolerance (không áp dụng cho environment); cleanup theo ownership. Có thể test geometry metadata mà không cần GPU.
- Browser WebGL thật: screenshot góc reset desktop, mobile (ví dụ 390px), xoay/zoom để kiểm tra các dụng cụ nhìn được, không giao nhau bất thường, không có console error. Dispose/recreate ít nhất 3 lần. Ghi ảnh thực, không giả lập kết quả.
- `npm.cmd run build:vendor`, `npm.cmd test`, chạy browser smoke theo harness P03. Nếu browser thiếu hoặc hình lỗi phải sửa trong scope và chạy lại.

## Acceptance criteria

- [ ] AC-01: Có bàn thực hành và tối thiểu 6 loại dụng cụ/mẫu theo inventory trên, hoặc thay thế tương đương có giải thích dựa trên lab hiện tại.
- [ ] AC-02: Factory/manifest/registry rõ ràng, ID unique/ổn định, không phụ thuộc router/backend, provenance tự tạo; có thể dùng cho lab khác.
- [ ] AC-03: Cảnh render thật ở desktop/mobile, đủ dụng cụ nhận biết, camera reset thấy toàn cảnh, không lỗi lifecycle/console; screenshot đã kiểm tra.
- [ ] AC-04: JS regression và browser smoke PASS. Không có kéo thả, raycasting, grading/attempt integration hoặc sửa reducer. Cập nhật STATUS/HANDOFF/EVIDENCE.

## Kết thúc

Báo inventory và đường dẫn screenshot. Dừng, chờ `3D-D1-P05`.


---

<!-- 3D-D1-P05.md -->

# 3D-D1-P05 — Tích hợp chế độ 2D/3D vào lab hành

**Thời lượng:** 75 phút  
**Phụ thuộc:** 3D-D1-P04 DONE.  
**Phạm vi:** T07. UI và lifecycle, không tích hợp action 3D ngày 2.

## Mục tiêu

Từ giao diện lab `onion-epidermis` hiện có, học sinh có thể chuyển sang xem bàn thực hành 3D và trở về đúng lượt 2D đang sử dụng, không tạo lượt mới hoặc thay đổi điểm do chuyển chế độ.

## Công việc

### P05-T01 — View adapter và điều khiển

- Sử dụng mapping P01 để chọn điểm mount an toàn tại lab view hiện có. Không thêm route riêng cho lab, không thay URL slug/experiment version/catalog, không tái cấu trúc router hoặc engine chung. Tạo adapter (đề xuất `public/js/simulation3d/views/lab3d-view.js`) mount core P03 + workbench P04 và trả cleanup.
- UI có hai nút/segmented control `Thực hành 2D` và `Xem trước 3D`, có trạng thái active/aria-pressed hoặc semantics tương đương. 2D là mặc định khi mở lab lần đầu. Chỉ hiện lựa chọn 3D cho `onion-epidermis`; 9 lab còn lại không đổi.
- Chế độ 3D có nhãn rõ: `Xem trước 3D — thực hành và chấm điểm trong chế độ 2D.` Có hướng dẫn chuột/chạm, nút `Đặt lại góc nhìn`, nút quay lại 2D, và danh sách dụng cụ bằng text nếu cần cho accessibility. Không hiển thị nút kéo thả/tool action giả; không có thao tác chấm điểm hoặc nút hoàn thành riêng trong 3D.
- Canvas responsive, container có chiều cao rõ, không tràn ngang ở 320/390 px, không chiếm hết viewport, không chặn scroll hoặc thao tác ngoài canvas. Điều khiển 2D/3D và reset dùng bàn phím được, focus hiển thị rõ. Cảnh không cần hoàn toàn accessible như thí nghiệm tương tác ngày 2 vì 2D là đường thực hành thay thế.
- Lazy-load module 3D bằng dynamic import chỉ khi người dùng chọn chế độ 3D (không fetch/bundle Three.js vào initial path của 2D). Kiểm tra bằng network trace thực tế.

### P05-T02 — State isolation và lifecycle

- Giữ canonical lab state và attempt ID hiện hành; ưu tiên giữ nguyên view 2D mounted, ẩn bằng cơ chế HTML/CSS thích hợp trong khi preview, rồi hiện lại. Chỉ thay view theo phương án khác nếu chứng minh không reset state hoặc remount tạo attempt; không thay API contract hoặc auth.
- Tránh ẩn các modal/lifecycle có ảnh hưởng bất ngờ. Nếu 2D đang có request pending, không hủy/ghi lại action; cho luồng đã bắt đầu hoàn tất theo logic cũ. Không phát sinh action mới từ 3D.
- Không gọi `POST` attempt/action, reset, complete, hoặc mutation từ việc vào/rời 3D; không đổi step/score/history. Guest vẫn không gọi attempt API. Student giữ ownership và điểm từ server. Ngày 1 không cần chạy real Atlas.
- Khi rời 3D, đổi hash route, logout, rời lab hoặc reset theo flow 2D hiện hành, cleanup engine đúng một lần, bảo toàn chính sách 2D cũ. Không giữ RAF/controls/canvas khi không còn view. Nếu import đang pending và người dùng rời/đổi mode, dùng guard lifecycle/token để không mount muộn; nếu double-click, không tạo hai canvas.

### P05-T03 — Fallback

- Khi import lỗi, WebGL init lỗi/context lost hoặc scene creation fail: cleanup phần đã tạo, quay về 2D đang có, hiển thị thông báo Việt ngắn (`Thiết bị chưa hỗ trợ mô phỏng 3D. Bạn vẫn có thể thực hành 2D.` hoặc thông báo lỗi tải phù hợp). Không reset state, không retry vô hạn, không ẩn nút 2D. Nếu cần retry, chỉ qua thao tác người dùng.
- Không dùng `alert` chặn UI, không lộ stack trace/secret cho người dùng; console lỗi có kiểm soát theo convention. Thông báo dùng vùng status accessible, không thay đổi feedback nghiệp vụ hiện có.

### P05-T04 — Kiểm thử

- JS unit: capability theo slug, adapter mode/lifecycle, lazy-load chỉ khi vào 3D, failure/cancel pending import, repeated dispose. Theo convention `tests/js/*.test.js`.
- Browser offline thật: vào thư viện -> lab hành -> mặc định 2D; thực hiện ít nhất một action đúng của 2D, ghi canonical state hiển thị; chuyển sang 3D, xoay/zoom/reset; về 2D và xác minh tiến độ không đổi; hoàn thành lab 2D theo flow hiện có.
- Browser: chuyển qua lại >= 3 lần, click nhanh, đi sang lab khác trong lúc load, quay lại; không canvas/RAF trùng, không uncaught error. Kiểm tra 320/390/1440 hoặc kích thước tương đương, chuột/bàn phím/chạm theo công cụ hiện có. Kiểm tra lab khác không hiện 3D.
- Browser mock/route interception cho failure import/WebGL/context loss; fallback giữ state. Network trace xác minh không tải Three.js trước khi chọn 3D, không CDN, không mutation request mới do toggle. Kiểm tra guest no attempt API; nếu test student dùng fake/mocked backend thì ghi rõ chỉ là mock, không là persistence PASS. Nếu harness student offline không sẵn có, ghi limitation và kiểm tra code đường dispatch/state; real Atlas được hoãn ngày 3.
- `npm.cmd run build:vendor`, `npm.cmd test`, Python offline test nếu sửa static/backend whitelist. Không chạy real Atlas hoặc Vercel.

## Acceptance criteria

- [ ] AC-01: Lab hành có hai chế độ, 2D mặc định, 3D xem trước có đầy đủ bàn/dụng cụ và camera controls. 9 lab còn lại không đổi UI hỗ trợ 3D.
- [ ] AC-02: Chuyển mode không thay progress/attempt/score, không phát sinh mutation; 2D vẫn hoàn thành được và dùng logic hiện có. Guest được kiểm thử thực, student path có bằng chứng kiểm tra mã và mock nếu có.
- [ ] AC-03: Lazy-load, cleanup, race khi đổi mode và WebGL/import failure fallback được kiểm thử; responsive 320/390/desktop, keyboard controls hoạt động.
- [ ] AC-04: JS regression và browser test mới PASS, Python offline PASS nếu đã thay backend/static; không chỉnh reducer/schema/API/seed. Cập nhật STATUS/HANDOFF/EVIDENCE.

## Kết thúc

Báo URL local thật, bước mở 3D, screenshot, kết quả bảo toàn tiến độ. Dừng, chờ `3D-D1-P06`.


---

<!-- 3D-D1-P06.md -->

# 3D-D1-P06 — Kiểm thử tổng hợp và bàn giao ngày 1

**Thời lượng:** 45 phút + dùng dự phòng nếu regression dài  
**Phụ thuộc:** 3D-D1-P05 và 3D-D1-P05X DONE (mở rộng được giao 2026-12-04).  
**Phạm vi:** T08 (kiểm thử, review và chuẩn bị commit/push; không tự commit/push).

## Mục tiêu

Chứng minh nền tảng 3D hoạt động trên nhánh riêng, không làm hỏng phiên bản 2D; bàn giao bản demo local và evidence có thể kiểm tra trước khi người dùng quyết định commit/push hoặc giao ngày 2.

## Công việc

### P06-T01 — Regression bắt buộc

- Xác minh đúng branch, working tree, diff từ base SHA P01; review code/test thực tế. Không chỉ tin trạng thái DONE các phase cũ. Kiểm tra `git diff --check` và các file mới (untracked cũng cần review).
- Chạy lại theo README (PowerShell từ root; dùng venv hiện có):

```powershell
npm.cmd ci
npm.cmd run build:vendor
npm.cmd test
.\.venv\Scripts\python.exe -m pytest tests/python -q -p no:cacheprovider
```

- Chỉ chạy offline theo quy tắc chung. Ghi số PASS/FAIL/SKIP thật. Các Atlas integration test bị SKIP có chủ đích, không được tuyên bố persistence đã nghiệm thu.
- Mở Flask offline trên port trống, bằng Python venv, thiết lập `BIOLAB_PERSISTENCE_ENABLED=false` và cô lập env credential ở process riêng. Dùng hướng dẫn README và biến `BIOLAB_BASE_URL` cho harness. Không kill server của người dùng, không dùng port đang chiếm dụng.
- Chạy browser suite đã có trong repo (xác nhận đường dẫn từ P01):

```powershell
node tests/e2e/run-phase02.mjs
node tests/e2e/phase04.mjs
node tests/e2e/library04.mjs
# Them lenh 3D smoke/E2E moi tu phase P03-P05, ghi lenh chinh xac
```

Các suite dùng DB thật như persistence04/auth/phase03 không chạy trong ngày 1. Nếu suite offline vô tình đòi credential, đọc harness và tách phần offline được hỗ trợ; không cấp DB thật hoặc sửa test để bỏ gate. Nếu không chạy được regression bắt buộc, ghi BLOCKED thay vì DONE.

### P06-T02 — Ma trận browser QA

| Case | Kết quả mong đợi |
|---|---|
| Guest mở thư viện | 10 lab, phân bố 3/3/2/2 không đổi |
| Guest mở từng lab trong 10 lab | Mặc định 2D, không tải Three.js hoặc scene trước khi chọn 3D |
| Lab hành thao tác 2D rồi xem 3D | Đúng tiến độ trước/sau, không action POST do đổi mode |
| 3D desktop | Đủ bàn/dụng cụ, orbit/zoom/reset, không lỗi JS |
| 3D mobile 390/320 | Không overflow, điều khiển và nút về 2D dùng được |
| Đổi mode nhanh, >= 3 lần; rời route | Cleanup, không canvas/RAF/listener tồn dư hoặc mount muộn |
| WebGL/import/context lost | Thông báo tiếng Việt, về 2D, giữ tiến độ |
| Toàn bộ 10 lab | Đúng cảnh theo slug, orbit/zoom/reset, toggle giữ tiến độ; 2D hoạt động như trước |
| Static/vendor | Same-origin, 200 đúng file; file private vẫn không lộ |
| Student path | Kiểm tra không đổi contract/attempt; mock nếu harness sẵn có; real Atlas chưa nghiệm thu |

- Kiểm tra screenshot thực (2D, 3D desktop và mobile đủ 10 lab, fallback). Lưu vào `test-results/` hoặc convention ignored hiện hành, ghi đường dẫn evidence; không commit ảnh chứa thông tin cá nhân hoặc log credential.
- Ghi browser/version, kích thước viewport, GPU/WebGL có/không, kích thước bundle, thời gian đo nếu có; không tự bịa FPS hoặc tuyên bố tối ưu toàn bộ thiết bị từ một phép thử.
- Nếu phát hiện lỗi, chỉ sửa lỗi thuộc ngày 1 trên branch feature, chạy lại gate liên quan; không mở rộng sang raycast/drag/adapter action hay grading.

### P06-T03 — Bàn giao

- Cập nhật STATUS các phase ngày 1 gồm P05X, HANDOFF và EVIDENCE. Chỉ P06 DONE nếu tất cả AC của P06 thực sự đạt và P01–P05/P05X đã DONE. Nếu blocker tồn tại, ghi cụ thể, không mở phase ngày 2.
- Ghi lệnh chạy local, port thực tế, URL `http://127.0.0.1:<PORT>/#/lab/onion-epidermis`, hướng dẫn demo: mở lab -> thực hành 2D một bước -> Xem trước 3D -> xoay/zoom/reset -> về 2D. Nếu server đã dừng, nói rõ cần khởi động lại; không tuyên bố URL live khi chưa kiểm tra.
- Ghi danh sách file mới/sửa, các quyết định kiến trúc, những hạn chế: procedural geometry, no 3D actions, no real Atlas, no deploy/merge.
- Ghi checklist bàn giao cho ngày 2: model registry/IDs, vị trí reducer dispatch, lifecycle API, những vấn đề còn tồn tại, test regression cần giữ. Không code ngày 2.
- Chuẩn bị lệnh Git để người dùng chạy **sau khi duyệt diff**. Không tự chạy các lệnh commit/push sau (vẫn áp dụng AGENTS). Chỉ stage file thuộc scope; không dùng `git add .` nếu có thay đổi ngoài scope. Nếu đã commit riêng sau phase trước, không commit trùng.

```powershell
git branch --show-current  # phai la feature/3d-lab
git status --short
git diff --stat
git diff --check
# Sau khi duyet: git add -- <danh-sach-file-trong-scope-da-kiem-tra>
# git diff --cached --stat
# git commit -m "feat: establish BioLab 3D simulation foundation"
# git push -u origin feature/3d-lab
```

Vercel có thể tạo Preview tự động khi push tùy cấu hình; vì ngày 1 chỉ nghiệm thu local, không push nếu người dùng chưa chấp nhận tác động này. Preview phải được kiểm soát môi trường riêng và không dùng DB production; việc deploy thật và merge chưa được giao. Không tự bật/tắt cấu hình Vercel.

## Acceptance criteria

- [ ] AC-01: P01–P05/P05X đã DONE; review diff, build sạch, JS tests, Python offline PASS; test Atlas skip ghi riêng; không có lỗi regression hoặc thay đổi ngoài scope.
- [ ] AC-02: Browser regression 2D hiện hành và các case 3D bắt buộc ở trên PASS, screenshot thực đã kiểm tra. Không đánh dấu PASS case chưa chạy.
- [ ] AC-03: Demo local hoạt động/đã được kiểm tra với hướng dẫn rõ; 2D giữ logic, 3D là preview, không dùng DB thật.
- [ ] AC-04: STATUS/HANDOFF/EVIDENCE đầy đủ, báo hạn chế và kế hoạch ngày 2, branch đúng; chưa commit/push/merge/deploy ngoài yêu cầu của người dùng.

## Kết thúc

Báo cáo `DAY 1 DONE` chỉ khi đạt đủ gate. Nếu chưa đạt thì `DAY 1 BLOCKED` hoặc `IN_PROGRESS` và nêu việc còn lại. Dừng hoàn toàn; không tự thực hiện ngày 2, không tự merge main.


---

<!-- PROMPTS.md -->

# BioLab 3D — Lệnh giao việc cho Agent (Ngày 1)

Copy từng block khi muốn giao đúng phase. Không gửi tất cả cùng lúc. Sau mỗi phase, xem báo cáo và EVIDENCE; chỉ gửi lệnh tiếp khi phase trước DONE. Các lệnh không cấp quyền commit/push/deploy.

## Phase 1

```text
Thực hiện duy nhất phase 3D-D1-P01 theo docs/tasks/3d-day1/README.md và docs/tasks/3d-day1/3D-D1-P01.md. Đọc AGENTS.md, STATUS/HANDOFF, audit repository, tạo hoặc dùng nhánh feature/3d-lab đúng điều kiện, kiểm thử baseline. Hoàn thành AC, cập nhật STATUS/HANDOFF/EVIDENCE, báo kết quả thực tế rồi dừng. Không thực hiện phase tiếp theo, không commit/push/deploy.
```

## Phase 2

```text
Thực hiện duy nhất phase 3D-D1-P02 theo docs/tasks/3d-day1/README.md và docs/tasks/3d-day1/3D-D1-P02.md. Xác minh P01 DONE và branch feature/3d-lab. Tích hợp Three.js vào pipeline vendor hiện có, bảo toàn Chart.js. Chạy test bắt buộc, cập nhật STATUS/HANDOFF/EVIDENCE, báo kết quả rồi dừng. Không làm phase khác, không commit/push/deploy.
```

## Phase 3

```text
Thực hiện duy nhất phase 3D-D1-P03 theo docs/tasks/3d-day1/README.md và docs/tasks/3d-day1/3D-D1-P03.md. Xác minh P02 DONE và đúng branch. Xây dựng Scene Engine độc lập, camera, controls, resize, lifecycle và cleanup. Kiểm thử WebGL thật, cập nhật STATUS/HANDOFF/EVIDENCE rồi dừng. Không tích hợp lab UI, không làm phase khác, không commit/push/deploy.
```

## Phase 4

```text
Thực hiện duy nhất phase 3D-D1-P04 theo docs/tasks/3d-day1/README.md và docs/tasks/3d-day1/3D-D1-P04.md. Xác minh P03 DONE và đúng branch. Xây dựng thư viện dụng cụ procedural và bàn thực hành lab hành, registry ID, kiểm thử và screenshot thật. Cập nhật STATUS/HANDOFF/EVIDENCE rồi dừng. Không raycast/kéo thả hoặc làm phase khác, không commit/push/deploy.
```

## Phase 5

```text
Thực hiện duy nhất phase 3D-D1-P05 theo docs/tasks/3d-day1/README.md và docs/tasks/3d-day1/3D-D1-P05.md. Xác minh P04 DONE và đúng branch. Tích hợp 2D/3D preview chỉ ở lab onion-epidermis, lazy-load, bảo toàn state/attempt, cleanup và fallback WebGL. Kiểm thử thật, cập nhật STATUS/HANDOFF/EVIDENCE rồi dừng. Không thực hiện action 3D hay làm phase khác, không commit/push/deploy.
```

## Phase 6

```text
Thực hiện duy nhất phase 3D-D1-P06 theo mục P06 trong plan này. Xác minh P01–P05/P05X DONE và đúng branch. Chạy regression offline, browser QA đủ 10 lab và review diff, bàn giao demo local + evidence ngày 1. Báo rõ test chưa chạy, lỗi, hạn chế; chỉ DONE khi đủ gate. Dừng sau ngày 1, không tự làm ngày 2, không commit/push/merge/deploy.
```

## Nếu một phase bị chặn

```text
Tiếp tục đúng phase 3D-D1-Pxx đang IN_PROGRESS/BLOCKED, đọc STATUS/HANDOFF/EVIDENCE và file phase tương ứng. Xử lý blocker trong phạm vi, chạy lại gate thực tế. Không tự chuyển phase, không sửa contract hoặc giảm test để đạt DONE, không commit/push/deploy.
```

## Sau khi duyệt ngày 1 (chỉ khi muốn commit/push)

Người dùng có thể tự chạy Git theo P06 hoặc giao lệnh riêng. Nếu muốn agent commit, kiểm tra branch, file scope và diff trước. Push có thể tự tạo Vercel Preview; chỉ cho phép sau khi người dùng hiểu tác động và môi trường Preview được kiểm tra an toàn. Chưa merge `main`.


---

<!-- EVIDENCE.md -->

# BioLab 3D — Nhật ký bằng chứng ngày 1

**Trạng thái:** Chưa thực hiện. Tất cả ô bên dưới là template, không phải kết quả test. Agent cập nhật sau mỗi phase được giao, không ghi secret hoặc dữ liệu người dùng thật.

## Baseline và mapping (P01)

- Branch: NOT VERIFIED
- Base SHA / remote relationship: NOT VERIFIED
- Node / npm / Python: NOT VERIFIED
- Repo dirty status (redacted): NOT VERIFIED
- Router / view mount & teardown (path + symbol): NOT VERIFIED
- Lab hành view/state/reducer/inventory (path + symbol): NOT VERIFIED
- Guest/student attempt dispatch path: NOT VERIFIED
- Static whitelist / vendor / Vercel build mapping: NOT VERIFIED
- Test harness / offline startup procedure: NOT VERIFIED
- P04-08/P01-04 status + local scope decision: NOT VERIFIED

## Phase tracking (tham chiếu STATUS, không thay thế STATUS)

| Phase | Trạng thái ban đầu | Evidence / blocker |
|---|---|---|
| 3D-D1-P01 | TODO (chờ giao) | NOT RUN |
| 3D-D1-P02 | TODO | NOT RUN |
| 3D-D1-P03 | TODO | NOT RUN |
| 3D-D1-P04 | TODO | NOT RUN |
| 3D-D1-P05 | TODO | NOT RUN |
| 3D-D1-P06 | TODO | NOT RUN |

## Nhật ký phase (lặp lại mẫu cho từng phase)

### 3D-D1-Pxx — NOT RUN

- Thời điểm / branch / SHA:
- Task con và kết quả:
- File mới/sửa:
- Quyết định và lý do:
- API/module mapping thực tế (nếu đổi tên so với đề xuất):
- Version/bundle size/license hoặc inventory/provenance (nếu phù hợp):

| Lệnh / case test | PASS/FAIL/SKIP/NOT RUN | Số test / thời gian / evidence |
|---|---|---|
| Chưa chạy | NOT RUN | — |

| Acceptance criterion | PASS/FAIL/NOT RUN | Bằng chứng |
|---|---|---|
| Chưa kiểm tra | NOT RUN | — |

- Screenshot paths (không chứa dữ liệu cá nhân):
- Local URL / server running or stopped:
- Blocker / giới hạn / test không chạy:
- Phase tiếp theo đủ dependency (chưa làm):
- Git commit/push/deploy: NOT RUN, cần yêu cầu riêng.

## Bàn giao ngày 2 (điền sau P06)

- Scene Engine API thực tế:
- Workbench registry + model ID mapping:
- Adapter mode lifecycle:
- Vị trí dispatch/reducer cần dùng ngày 2:
- Regression cần giữ:
- Vấn đề còn lại / giới hạn:

## Phạm vi bổ sung người dùng duyệt 2026-12-04

3D-D1-P05X được chèn giữa P05 và P06: [đặc tả](3d-day1/3D-D1-P05X.md).
P01–P05 và bằng chứng lịch sử giữ nguyên; giới hạn onion-only được thay bằng preview đủ 10 lab.
P06 chưa được giao; ma trận nghiệm thu P06 nay bao phủ 10 lab, lazy theo slug, lifecycle/fallback và screenshot desktop/mobile từng lab.
