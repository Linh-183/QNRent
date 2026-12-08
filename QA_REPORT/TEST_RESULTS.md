# Kết quả Kiểm thử Hệ thống QNRent (`TEST_RESULTS.md`)

## 1. Tổng hợp kết quả Playwright E2E (Lần chạy sau cùng)
- **Lệnh thực thi**: `npx playwright test`
- **Tổng số test suite**: 8
- **PASS**: **8**
- **FAIL**: **0**
- **BLOCKED**: **0**
- **Thời gian chạy**: `59.8s`
- **HTML Report**: `QA_REPORT/playwright-report/index.html`
- **JSON Report**: `QA_REPORT/playwright-results.json`
- **Backup DB trước QA**: `QA_REPORT/db_backup_before_qa.json`

## 2. Chi tiết từng nhóm kiểm thử
| File Test | Mô tả | Kết quả |
|---|---|---|
| `01-auth-and-rbac.spec.js` (3 tests) | Đăng ký UI 3 tài khoản QA, kiểm tra trùng email, đăng nhập sai/không tồn tại, RBAC chặn truy cập chéo vai trò | **3/3 PASS** |
| `02-landlord-crud-and-flow.spec.js` (1 test) | Dashboard, tạo khu trọ, đăng phòng kèm upload ảnh thực tế, sửa phòng, ẩn/hiện phòng, thêm tạm trú CCCD, kiểm tra không còn dữ liệu minh họa giả, cập nhật hồ sơ | **1/1 PASS** |
| `03-admin-flow.spec.js` (1 test) | Dashboard, thống kê, xác minh chủ trọ, khóa/mở tài khoản, duyệt phòng `QA-101`, CRUD danh mục & nội dung, báo cáo, nhật ký hoạt động, lưu cài đặt | **1/1 PASS** |
| `04-tenant-and-cross-role-flow.spec.js` (1 test) | Tìm kiếm, kết quả rỗng, chi tiết phòng, lightbox, Q&A, yêu thích, đặt lịch xem & thuê, so sánh phòng, bài đăng sinh viên, duyệt lịch + tạo hợp đồng + ký hợp đồng liên vai trò | **1/1 PASS** |
| `05-security-and-responsive.spec.js` (2 tests) | Ký tự đặc biệt regex, ObjectId không hợp lệ, payload XSS (`<script>`, `<img onerror>`), kiểm tra responsive `1920px`, `1366px`, `768px`, `390px` + mobile drawer | **2/2 PASS** |

## 3. Lỗi đã sửa & tồn tại
- **Số lỗi phát hiện & đã sửa**: 9 nhóm lỗi (`BUG-001` đến `BUG-009`), đã kiểm thử lại toàn bộ và xác nhận không còn lỗi JS console, không còn HTTP 500, không còn tràn ngang trên mobile.
- **Số lỗi còn tồn tại**: 0 lỗi chặn luồng chính.
