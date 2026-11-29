# P05-01 — Viewer tế bào thực vật 3D và Blender workflow

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P04-06. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/07-EXTENSIONS.md` — A
- `docs/specs/02-ARCHITECTURE.md` — D
- `docs/specs/08-QUALITY_DEPLOYMENT.md` — A/D — assets

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`public/js/models/plant-cell.js, public/js/{app,router}.js, public/css/styles.css, public/assets/models/, public/assets/images/, scripts/build-vendor.mjs, package*.json, ASSET_LICENSES.md, docs/workflow/BLENDER_WORKFLOW.md, tests/e2e/plant-cell.md, README.md`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Cài Three.js qua npm pin lockfile, bundle vendor local, xây procedural model và controls, labels 5 bộ phận, click/keyboard list, reset zoom, dispose.
2. Kiểm tra Blender có sẵn; nếu có, tạo/export tài nguyên tự tạo và GLTFLoader nếu phù hợp; nếu không, ghi rõ chưa có asset Blender, hướng dẫn thực hiện, không tải asset mơ hồ hoặc tạo file giả.
3. Fallback SVG nếu WebGL không có/lỗi, cùng nhãn; không sửa experiment state/scoring. Nhãn mô hình khái quát khác tế bào biểu bì hành.

## 5. Acceptance criteria

- [ ] Viewer xoay/zoom/chọn/label, fallback hoạt động, route cleanup, npm ci/build pass. Có provenance asset.
- [ ] Nếu Blender không có: viewer baseline đạt, deliverable asset Blender ghi chưa nghiệm thu (không claim đã làm); chỉ DONE kỹ thuật nếu baseline được người dùng chấp nhận, nếu chưa thì BLOCKED.

## 6. Kiểm thử phải chạy

- npm ci
- npm run build:vendor
- npm test
- python -m pytest
- Browser smoke WebGL, fallback, route exit; kiểm tra GLB nếu có.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
