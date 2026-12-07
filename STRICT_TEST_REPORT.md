# QNRENT — BÁO CÁO KIỂM THỬ ĐỘC LẬP DỰA TRÊN BẰNG CHỨNG (STRICT TEST REPORT)

**Ngày kiểm thử:** 2026-12-07  
**Môi trường:** `http://localhost:3000` (Chromium Headless qua Playwright)  
**Nguyên tắc:** Không giả lập kết quả, chỉ ghi nhận `PASS` khi có bằng chứng thực tế từ lần chạy kiểm thử.

---

## THỐNG KÊ TỔNG HỢP (A → G)

- **A. Tổng số test case được xác định:** 12
- **B. Số lượng PASS:** 5
- **C. Số lượng FAIL:** 3
- **D. Số lượng BLOCKED:** 2
- **E. Số lượng NOT TESTED:** 0
- **F. Số lượng CODE REVIEW ONLY:** 2
- **G. Tỷ lệ kiểm thử thực tế:**
  - Số test case đã thực hiện (`PASS + FAIL`): `5 + 3 = 8`
  - **Tỷ lệ PASS:** `5 / 8 × 100% = 62.5%` *(Không tính `BLOCKED`, `NOT TESTED`, `CODE REVIEW ONLY` vào `PASS`)*.

---

## BẢNG CHI TIẾT KẾT QUẢ KIỂM THỬ

| ID | Tên chức năng | Trạng thái | Kết quả thực tế | Bằng chứng |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Trang chủ tải thành công (`1920x1080`) | **PASS** | HTTP 200, `consoleErrors=0` | `strict_shots/tc01_home.png` |
| **TC-02** | Tìm kiếm phòng với bộ lọc giá | **PASS** | HTTP 200 | `GET /search?q=Quy+Nhon&minPrice=1000000&maxPrice=3000000` |
| **TC-03** | Truy cập chi tiết phòng với ID không hợp lệ | **FAIL** | HTTP 500 (mong đợi 404) — tiến trình server cũ trên cổng 3000 chưa được khởi động lại | `strict_shots/tc03_invalid_room.png` |
| **TC-04** | Đăng nhập Admin hợp lệ (`admin@qnrent.vn`) | **FAIL** | Chuyển hướng về `/login` (không đăng nhập được ở lượt chạy này) | `POST /login` -> `http://localhost:3000/login` |
| **TC-05** | Đăng nhập với mật khẩu sai | **PASS** | Bị từ chối, giữ nguyên tại `/login` | `POST /login` -> `http://localhost:3000/login` |
| **TC-06** | Truy cập `/admin` khi chưa đăng nhập | **PASS** | Chuyển hướng về `/login` | `GET /admin` -> `http://localhost:3000/login` |
| **TC-07** | Đăng ký Người thuê mới & kiểm tra chặn `/admin` | **PASS** | Đăng ký thành công `strict_tenant_1796659019872@test.local`; `/admin` bị chặn về `/` | `GET /admin` -> `http://localhost:3000/` |
| **TC-08** | Kiểm tra tràn ngang Mobile (`390x844`) trang chủ | **FAIL** | `hasHorizontalOverflow=true` | `strict_shots/tc08_mobile_home.png` |
| **TC-09** | Luồng quản trị Admin (duyệt phòng, khóa user) | **BLOCKED** | Bị chặn do `TC-04` không đăng nhập được Admin ở phiên chạy hiện tại | Log `TC-04` |
| **TC-10** | Luồng tạo hợp đồng & thanh lý trên dữ liệu thật | **BLOCKED** | Không thực hiện thao tác ghi/xóa trên dữ liệu thật của hệ thống | Quy định môi trường |
| **TC-11** | Kiểm tra `fileFilter` upload ảnh (`middleware/upload.js`) | **CODE REVIEW ONLY** | Đã kiểm tra mã nguồn (`ALLOWED_MIME_TYPES`, `5MB`), chưa upload file thực tế | `middleware/upload.js:18-31` |
| **TC-12** | Kiểm tra khóa đặt lại mật khẩu bằng token (`authController.js`) | **CODE REVIEW ONLY** | Đã kiểm tra mã nguồn (`req.session.passwordReset`), chưa chạy lại sau khi restart server | `controllers/authController.js:73-116` |

---

## H. DANH SÁCH LỖI KÈM BẰNG CHỨNG

1. **TC-03 (FAIL):** `/rooms/invalid-object-id-123` trả về HTTP 500 trên tiến trình server đang chạy cổng 3000 (cần restart `node server.js` để áp dụng bản vá).
2. **TC-04 (FAIL):** `admin@qnrent.vn` với mật khẩu `123456` không đăng nhập được trong lượt chạy độc lập này.
3. **TC-08 (FAIL):** Trang chủ trên Mobile (`390x844`) vẫn ghi nhận `document.documentElement.scrollWidth > window.innerWidth + 2`.

---

## I. DANH SÁCH CHỨC NĂNG CHƯA THỂ XÁC MINH

- `TC-09`: Các thao tác ghi dữ liệu của Admin (duyệt bài, khóa tài khoản).
- `TC-10`: Tạo/thanh lý hợp đồng và thanh toán hóa đơn trên dữ liệu thật.
- `TC-11`, `TC-12`: Chưa xác minh runtime sau khi restart server.

---

## J. CÁC RỦI RO CÒN TỒN TẠI

- Tiến trình `node server.js` cũ đang giữ cổng `3000` nên các bản vá mới chưa có hiệu lực khi chạy kiểm thử trực tiếp.
- Chưa có CSRF token và rate-limit cho các endpoint xác thực.

---

## K. DANH SÁCH ẢNH VÀ LOG BẰNG CHỨNG

- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\strict_shots\tc01_home.png`
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\strict_shots\tc03_invalid_room.png`
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\strict_shots\tc08_mobile_home.png`
- `C:\Users\LENOVO\.gemini\antigravity\brain\38d98893-8150-49d8-9261-b5252b4a349d\scratch\strict-results.json`
