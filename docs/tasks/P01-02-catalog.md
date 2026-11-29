# P01-02 — Catalog nội dung và API đọc thí nghiệm

## 1. Mục tiêu và phụ thuộc

Chỉ thực hiện module trong task này, không làm task kế tiếp. **Dependencies:** P01-01. Đọc trạng thái thực tế và kiểm tra mã/test của dependencies, không chỉ tin nhãn DONE.

## 2. Context cần đọc

Luôn đọc `AGENTS.md`, `docs/workflow/STATUS.md`, `docs/workflow/HANDOFF.md` và file này. Đọc các mục sau, không load toàn bộ specs:

- `docs/specs/05-API_CORE.md` — A, B
- `docs/specs/experiments/ONION.md` — mục tiêu + hướng dẫn
- `docs/specs/experiments/PHOTOSYNTHESIS.md` — mục tiêu + hướng dẫn
- `docs/specs/experiments/GERMINATION.md` — mục tiêu + hướng dẫn

Đọc file code trực tiếp trong phạm vi dưới bằng tìm symbol/đoạn liên quan. Không đọc vendor, DB hoặc lockfile toàn bộ.

## 3. Phạm vi sửa

`data/experiments.json, backend/routes/catalog.py, backend/app.py (đăng ký route), tests/python/test_catalog.py`.

Được thêm test trực tiếp liên quan và cập nhật STATUS/HANDOFF theo quy tắc chung. Không đổi API/schema/stack ngoài task; nếu phải mở rộng, báo BLOCKED và đề xuất task sửa riêng. Không tự commit/push. **Ngoài phạm vi:** task kế tiếp, thay luật/stack/contract, cloud provisioning hoặc deploy thật; không ghi production.

## 4. Nhiệm vụ coding

1. Tạo đúng 3 records canonical theo schema, vị trí steps liên tiếp; mô tả mục tiêu, dụng cụ và hướng dẫn tiếng Việt từ spec, nhãn dữ liệu minh họa.
2. Tạo GET list/detail, load JSON từ path theo repo thay vì CWD, validate dữ liệu và ID/version không trùng; chưa dùng DB; id trong JSON/API là slug, steps nhúng trong record, không lộ internal ObjectId sau seed.
3. Không trả quiz answers hoặc file data trực tiếp.

## 5. Acceptance criteria

- [ ] List đúng projection, detail đủ fields, unknown id 404 JSON; 3 IDs/version khớp specs.
- [ ] Thiếu/sai catalog lỗi rõ, không silently fake data.

## 6. Kiểm thử phải chạy

- python -m pytest tests/python/test_catalog.py
- python -m pytest

Nếu chưa chạy được lệnh/browser vì môi trường, ghi NOT RUN + lý do; không ghi PASS giả. Nếu chưa đáp ứng kiểm thử bắt buộc, giữ BLOCKED/IN_PROGRESS, trừ giới hạn baseline được chính task và người dùng duyệt.

## 7. Bàn giao

Rà diff, cập nhật trạng thái task và điều kiện task kế tiếp trong `docs/workflow/STATUS.md`; thay `docs/workflow/HANDOFF.md` theo mẫu (tối đa khoảng 40 dòng). Nêu file đổi, test thực tế, blocker, quyết định cần duyệt, task tiếp theo. Dừng sau task này.
