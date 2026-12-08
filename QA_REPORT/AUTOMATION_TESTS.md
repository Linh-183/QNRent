# Hướng dẫn Chạy Kiểm thử Tự động (`AUTOMATION_TESTS.md`)

## 1. Công cụ sử dụng
- **Framework**: Microsoft Playwright (`@playwright/test`)
- **Cấu hình**: `playwright.config.js` (`baseURL: http://localhost:3000`, `workers: 1`, `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, HTML report tại `QA_REPORT/playwright-report`).

## 2. Danh sách file test tự động (`tests/e2e/`)
- `tests/e2e/01-auth-and-rbac.spec.js` — Đăng ký, đăng nhập, đăng xuất, kiểm tra trùng email, phân quyền RBAC.
- `tests/e2e/02-landlord-crud-and-flow.spec.js` — Dashboard, khu trọ, đăng/sửa/ẩn-mở phòng, upload ảnh, tạm trú CCCD, hồ sơ.
- `tests/e2e/03-admin-flow.spec.js` — Dashboard, người dùng, xác minh chủ trọ, khóa/mở khóa, duyệt tin, danh mục, nội dung, báo cáo, nhật ký, cài đặt.
- `tests/e2e/04-tenant-and-cross-role-flow.spec.js` — Tìm kiếm, chi tiết phòng, lightbox, Q&A, yêu thích, đặt lịch, so sánh, bài đăng sinh viên, luồng hợp đồng liên vai trò.
- `tests/e2e/05-security-and-responsive.spec.js` — Regex/ObjectId validation, chống XSS, kiểm tra responsive 4 kích thước màn hình (`1920px`, `1366px`, `768px`, `390px`).

## 3. Lệnh chạy test
Đảm bảo MongoDB và server (`node server.js`) đang chạy tại `http://localhost:3000`:
```bash
# Chạy toàn bộ test suite
npx playwright test

# Chạy một file cụ thể
npx playwright test tests/e2e/01-auth-and-rbac.spec.js

# Xem HTML Test Report
npx playwright show-report QA_REPORT/playwright-report
```
