# BÁO CÁO KIỂM TRA TOÀN DIỆN (FULL WEBSITE AUDIT & E2E TESTING) — QNRENT

**Ngày kiểm tra:** 2026-12-07  
**Phạm vi:** Toàn bộ mã nguồn (Backend Express/Mongoose, Middleware, Views EJS) và kiểm thử trực tiếp trên trình duyệt bằng **Playwright (Chromium)** tại `http://localhost:3000`.  
**Nguyên tắc:** Không chỉnh sửa mã nguồn, không xóa hoặc làm sai lệch dữ liệu thật trong cơ sở dữ liệu.

---

## 1. TỔNG QUAN DỰ ÁN

- **Tên dự án:** QNRent — Nền tảng tìm kiếm và quản lý nhà trọ dành cho sinh viên tại Quy Nhơn.
- **Công nghệ:** Node.js, Express `^5.2.1`, EJS `^5.0.1`, MongoDB + Mongoose `^9.3.1`, `express-session`, `bcryptjs`, `multer`.
- **Cấu trúc:** MVC truyền thống (`routes/`, `controllers/`, `models/`, `middleware/`, `views/`, `public/`).
- **Trạng thái khởi chạy:** Server chạy thành công tại `http://localhost:3000`, kết nối MongoDB `mongodb://127.0.0.1:27017/qnrent`.

---

## 2. DANH SÁCH TOÀN BỘ TRANG ĐÃ PHÁT HIỆN

Tổng cộng **39 route GET** (bao gồm trang công khai, xác thực, dùng chung, người thuê, chủ trọ, quản trị và trang lỗi 404):

- **Công khai & Xác thực:** `/`, `/search`, `/rooms/:id`, `/compare`, `/student-posts`, `/huongdanthue`, `/login`, `/register`, `/forgot-password`, `/404` (fallback).
- **Dùng chung (yêu cầu đăng nhập):** `/profile`, `/messages`, `/notifications`.
- **Người thuê (`/tenant`):** `/tenant`, `/tenant/favorites`, `/tenant/bookings`, `/tenant/contracts`, `/tenant/invoices`, `/tenant/maintenance`, `/tenant/profile`.
- **Chủ trọ (`/landlord`):** `/landlord`, `/landlord/posts`, `/landlord/tenants`, `/landlord/profile`, `/landlord/properties`, `/landlord/rooms`, `/landlord/rooms/:id/edit`, `/landlord/bookings`, `/landlord/contracts`, `/landlord/invoices`, `/landlord/invoices/export`, `/landlord/maintenance`, `/landlord/settings`.
- **Quản trị (`/admin`):** `/admin`, `/admin/landlords`, `/admin/categories`, `/admin/content`, `/admin/analytics`, `/admin/settings`, `/admin/users`, `/admin/rooms`, `/admin/reports`, `/admin/logs`.

---

## 3. DANH SÁCH TRANG ĐÃ KIỂM THỬ THÀNH CÔNG (PLAYWRIGHT)

Đã chạy Playwright kiểm thử tự động trên **4 kích thước màn hình** (`1920x1080`, `1366x768`, `768x1024`, `390x844`):
- **40 lượt kiểm tra trang công khai** (10 trang × 4 viewport): Tất cả tải thành công (HTTP 200, riêng trang `/nonexistent-page-404` trả về HTTP 404 đúng chuẩn), không có `pageerror`, không có ảnh vỡ (`naturalWidth === 0`), tốc độ tải trung bình ~550ms–1280ms.
- **13 trang Admin** (khi đăng nhập `admin@qnrent.vn`): Tải thành công HTTP 200, không lỗi console/JS.
- **10 trang Tenant + Shared** (với tài khoản test đăng ký mới `audit_tenant_*@test.local`): Tải thành công HTTP 200, không lỗi console/JS.
- **14 trang Landlord + Shared** (với tài khoản test đăng ký mới `audit_landlord_*@test.local`): Tải thành công HTTP 200, không lỗi console/JS.

---

## 4. DANH SÁCH CHỨC NĂNG ĐÃ KIỂM THỬ

- Đăng ký tài khoản mới (`nguoithue`, `chutro`), đăng nhập (`admin@qnrent.vn`), kiểm tra chuyển hướng khi chưa đăng nhập (`/profile`, `/messages`, `/notifications`, `/tenant`, `/landlord`, `/admin` đều chuyển hướng về `/login`).
- Tìm kiếm phòng trọ với tham số lọc (`/search?q=Quy+Nhon&minPrice=1000000&maxPrice=3000000`).
- Xem chi tiết phòng trọ hợp lệ (`/rooms/:id`) và không hợp lệ (`/rooms/invalid-object-id-123`).
- Kiểm tra phân quyền chéo (RBAC) giữa `nguoithue`, `chutro`, `quantri`.
- Kiểm tra responsive trên Desktop, Laptop, Tablet, Mobile.

---

## 5. CÁC LỖI PHÁT HIỆN ĐƯỢC & 6. VỊ TRÍ FILE, DÒNG CODE & 7. NGUYÊN NHÂN, HƯỚNG KHẮC PHỤC

### [CRITICAL] 1. Đặt lại mật khẩu không cần xác thực (Account Takeover)
- **Vị trí:** `controllers/authController.js` (dòng 72–87, hàm `resetPassword`) và `routes/authRoutes.js` (dòng 11).
- **Nguyên nhân:** `POST /forgot-password` nhận trực tiếp `{ email, newPassword }` và ghi đè mật khẩu của bất kỳ người dùng nào (bao gồm cả `admin@qnrent.vn`) mà không có OTP, token xác nhận qua email hay mật khẩu cũ.
- **Hướng khắc phục:** Triển khai cơ chế gửi token ngẫu nhiên có thời hạn (15 phút) qua email hoặc OTP xác thực trước khi cho phép đổi mật khẩu.

### [HIGH] 2. Upload file không kiểm tra định dạng (Stored XSS / Arbitrary File Upload)
- **Vị trí:** `middleware/upload.js` (dòng 10–21).
- **Nguyên nhân:** Cấu hình `multer` chỉ giới hạn `fileSize: 20MB` mà không có `fileFilter`. Người dùng có thể tải lên file `.html`, `.svg`, `.js` vào `public/uploads/` và truy cập trực tiếp qua `express.static('public')`, dẫn đến Stored XSS.
- **Hướng khắc phục:** Thêm `fileFilter` chỉ cho phép MIME type và đuôi file ảnh hợp lệ (`image/jpeg`, `image/png`, `image/webp`; `.jpg`, `.jpeg`, `.png`, `.webp`), giảm `fileSize` xuống ~5MB.

### [HIGH] 3. Lỗi HTTP 500 khi truyền ID phòng không hợp lệ
- **Vị trí:** `controllers/publicController.js` (dòng 95, hàm `roomDetail`) và `server.js` (dòng 46–49).
- **Nguyên nhân:** `Room.findById(req.params.id)` không kiểm tra `mongoose.isValidObjectId(req.params.id)` trước khi truy vấn. Khi truy cập `/rooms/invalid-object-id-123`, Mongoose ném `CastError`, làm server trả về HTTP 500 và lộ `err.message` ra HTML.
- **Hướng khắc phục:** Kiểm tra `if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).render('public/404', ...)` ở đầu hàm; ẩn chi tiết `err.message` trên môi trường production.

### [HIGH] 4. Dữ liệu Seed (`config/seed.js`) không khớp enum `role` của `User` Model
- **Vị trí:** `config/seed.js` (dòng 23, 32, 41, 50, 60) so với `models/User.js` (dòng 15).
- **Nguyên nhân:** `User.js` quy định `role: { enum: ['nguoithue', 'chutro', 'quantri'] }`, nhưng `seed.js` tạo user với `role: 'admin'`, `'landlord'`, `'tenant'`. Ngoài ra, khi kiểm thử thực tế, `sinhvien1@qnrent.vn` và `chutro1@qnrent.vn` không đăng nhập được với mật khẩu `123456`.
- **Hướng khắc phục:** Đồng bộ `config/seed.js` sử dụng đúng enum `'quantri'`, `'chutro'`, `'nguoithue'`.

### [MEDIUM] 5. Tràn màn hình ngang (Horizontal Overflow) trên Mobile (`390x844`)
- **Vị trí:** Giao diện các trang công khai (`/`, `/search`, `/student-posts`, `/login`, `/register`, `/forgot-password`, `/404`) trên viewport `390x844`.
- **Nguyên nhân:** Playwright ghi nhận `document.documentElement.scrollWidth > window.innerWidth + 2` trên toàn bộ 7 trang trên ở kích thước Mobile `390x844`.
- **Hướng khắc phục:** Kiểm tra CSS trong `public/css/` (`base.css`, `landing.css`, `components/header.css`), thêm `overflow-x: hidden` hợp lý hoặc sửa các phần tử có `width` cố định vượt quá `100%`.

### [LOW] 6. Cảnh báo bảo mật cấu hình Express & Session
- **Vị trí:** `server.js` (dòng 25–30).
- **Nguyên nhân:** `SESSION_SECRET` dùng giá trị mặc định `'qnrent-quynhon-2026-secret'` nếu thiếu biến môi trường; thiếu `sameSite: 'lax'` cho cookie, thiếu `helmet` và `express-rate-limit` cho các route `/login`, `/register`, `/forgot-password`.
- **Hướng khắc phục:** Bắt buộc cấu hình `SESSION_SECRET` qua `.env`, thêm `helmet`, `sameSite: 'lax'`, và rate-limiting cho các endpoint xác thực.

---

## 8. ẢNH CHỤP MÀN HÌNH CÁC LỖI GIAO DIỆN (MOBILE 390x844)

Các ảnh chụp màn hình bằng chứng (tràn ngang Mobile `390x844`) đã được lưu tại thư mục scratch của phiên làm việc:
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\screenshots\home_mobile.png`
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\screenshots\search_mobile.png`
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\screenshots\login_mobile.png`
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\screenshots\register_mobile.png`

---

## 9. CÁC VẤN ĐỀ VỀ BẢO MẬT VÀ HIỆU NĂNG

- **Bảo mật:**
  - Nghiêm trọng nhất là lỗ hổng **Reset Password không xác thực** (`authController.js:72-87`) và **Upload file không lọc định dạng** (`middleware/upload.js`).
  - Thiếu cơ chế chống **CSRF** cho toàn bộ các form `POST`.
  - Trang lỗi 500 in trực tiếp `err.message` ra HTML (`server.js:48`).
- **Hiệu năng:**
  - Thời gian tải trang trên local đạt mức tốt (550ms–1280ms), không có tài nguyên nào bị treo hoặc 404 ngoài ý muốn.

---

## 10. NHỮNG PHẦN CHƯA THỂ KIỂM THỬ VÀ LÝ DO

- **Các luồng ghi dữ liệu nghiệp vụ sâu** (tạo phòng mới có upload ảnh thật, duyệt bài đăng bởi Admin, tạo hợp đồng & thanh toán hóa đơn): Không thực hiện thao tác ghi/xóa trên dữ liệu thật của hệ thống theo đúng nguyên tắc audit ("Không xóa dữ liệu, không thay đổi cấu trúc database và không thực hiện thao tác gây ảnh hưởng dữ liệu thật").
- **Tài khoản `sinhvien1@qnrent.vn` và `chutro1@qnrent.vn`:** Không đăng nhập được bằng mật khẩu mẫu `123456` trong `seed.js`, nên đã thay thế bằng tài khoản test đăng ký mới (`audit_tenant_*@test.local`, `audit_landlord_*@test.local`) để kiểm thử đầy đủ các trang của Tenant và Landlord.
