# P06-03 — Bàn giao phiên bản và tài liệu demo

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P06-02. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/08-QUALITY_DEPLOYMENT.md` — A, D
- `docs/specs/01-PRODUCT_REQUIREMENTS.md` — B, D
- `docs/specs/02-ARCHITECTURE.md` — E

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`README.md, docs/workflow/RELEASE_CHECKLIST.md, docs/workflow/CONTENT_REVIEW.md (chỉ ghi review thực tế), docs/workflow/DEPLOYMENT.md (kết quả xác minh), ASSET_LICENSES.md, tests/e2e/ (kết quả checklist)`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Kiểm tra từng gate và FR-01–15 (optional ghi skipped), chạy regression; lập hướng dẫn demo guest/student/teacher và setup mới, env/schema/index/seed/Atlas backup và restore, known limitations.
2. Phân biệt done kỹ thuật vs content review/privacy/production. Không tạo ảnh/screenshot giả, không ký thay giáo viên; ghi asset Blender nếu chưa có.
3. Chỉ hướng dẫn deploy/commit/push; remote deploy nếu người dùng yêu cầu ở phiên riêng. Nếu blocker core, không gắn release-ready, đề xuất fix nhỏ.

## 5. Acceptance criteria

- [ ] README lệnh được xác minh hoặc ghi chưa chạy, checklist có actual test results và limitation; source không chứa DB thật/secret.
- [ ] MVP/phase5 status rõ; không tuyên bố production-ready khi chưa thẩm định/persistence test.

## 6. Kiểm thử phải chạy

- python -m pytest
- npm test
- npm run build:vendor
- Rà E2E, docs/links, git diff, secrets/asset license.

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
