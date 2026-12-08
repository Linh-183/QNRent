# Kế hoạch Kiểm thử Hệ thống QNRent (`TEST_PLAN.md`)

## 1. Phạm vi kiểm thử
- **Công khai**: `/`, `/search`, `/rooms/:id`, `/rooms/:id/qa`, `/compare`, `/student-posts`, `/huongdanthue`, `/login`, `/register`, `/forgot-password`, `/logout`, `/profile`.
- **Người thuê (`nguoithue`)**: `/tenant`, `/tenant/favorites`, `/tenant/bookings`, `/tenant/contracts`, `/tenant/invoices`, `/tenant/maintenance`, `/tenant/profile`, `/messages`, `/notifications`.
- **Chủ trọ (`chutro`)**: `/landlord`, `/landlord/properties`, `/landlord/rooms`, `/landlord/rooms/:id/edit`, `/landlord/posts`, `/landlord/tenants`, `/landlord/bookings`, `/landlord/contracts`, `/landlord/invoices`, `/landlord/maintenance`, `/landlord/settings`, `/landlord/profile`.
- **Quản trị (`quantri`)**: `/admin`, `/admin/users`, `/admin/landlords`, `/admin/rooms`, `/admin/categories`, `/admin/content`, `/admin/reports`, `/admin/analytics`, `/admin/logs`, `/admin/settings`.

## 2. Danh sách nhóm Test Case
1. **Xác thực & Phân quyền (`01-auth-and-rbac.spec.js`)**:
   - Đăng ký 3 tài khoản QA (`chutro`, `nguoithue` x2) qua giao diện `/register`.
   - Kiểm tra trùng email, sai mật khẩu, tài khoản không tồn tại.
   - Kiểm tra RBAC: chưa đăng nhập bị chuyển về `/login`, truy cập chéo vai trò bị chặn về `/`.
2. **Nghiệp vụ Chủ trọ (`02-landlord-crud-and-flow.spec.js`)**:
   - Dashboard, thêm khu trọ, đăng phòng kèm upload ảnh thực tế, sửa phòng, ẩn/mở phòng, thêm hồ sơ tạm trú CCCD, kiểm tra trang hợp đồng/hóa đơn không còn dữ liệu giả, cập nhật hồ sơ.
3. **Nghiệp vụ Quản trị (`03-admin-flow.spec.js`)**:
   - Dashboard, thống kê, xác minh chủ trọ, khóa/mở khóa tài khoản, duyệt tin đăng `QA-101`, thêm/xem danh mục & nội dung, xem báo cáo, nhật ký hoạt động, lưu cài đặt.
4. **Nghiệp vụ Người thuê & Luồng liên kết (`04-tenant-and-cross-role-flow.spec.js`)**:
   - Tìm kiếm, lọc, kết quả rỗng, chi tiết phòng, lightbox ảnh, hỏi đáp Q&A, lưu yêu thích, đặt lịch xem & yêu cầu thuê, so sánh phòng, đăng bài tìm trọ/ở ghép.
   - Luồng liên kết: Chủ trọ duyệt lịch hẹn $\rightarrow$ Tạo hợp đồng $\rightarrow$ Người thuê ký xác nhận hợp đồng.
5. **Bảo mật, Validate & Responsive (`05-security-and-responsive.spec.js`)**:
   - Ký tự đặc biệt regex trong tìm kiếm, ObjectId không hợp lệ, payload XSS trong bài đăng sinh viên.
   - Kiểm tra tràn ngang (horizontal overflow) tại `1920px`, `1366px`, `768px`, `390px` và menu mobile drawer.
