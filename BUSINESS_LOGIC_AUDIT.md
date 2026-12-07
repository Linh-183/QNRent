# QNRENT — BÁO CÁO PHÂN TÍCH NGHIỆP VỤ & LỖ HỔNG CHỨC NĂNG (BUSINESS LOGIC AUDIT)

**Ngày đánh giá:** 2026-12-07  
**Phạm vi:** Reverse engineering toàn bộ `controllers/`, `models/`, `routes/`, `views/` và đối chiếu với kết quả kiểm thử Playwright.  
**Nguyên tắc:** Không sửa code, không thay đổi database.

---

## 1. DANH MỤC CHỨC NĂNG HIỆN CÓ

- **Công khai & Tìm kiếm:** Trang chủ (`/`), tìm kiếm & lọc phòng (`/search`), chi tiết phòng (`/rooms/:id`), so sánh phòng (`/compare`), diễn đàn sinh viên tìm trọ/ở ghép (`/student-posts`), hướng dẫn thuê (`/huongdanthue`).
- **Xác thực & Tài khoản:** Đăng ký, đăng nhập, đăng xuất, quên mật khẩu, hồ sơ cá nhân (`/profile`).
- **Người thuê (`/tenant`):** Tổng quan, yêu thích, đặt lịch xem/yêu cầu thuê, giữ chỗ 24h, hợp đồng & gia hạn, hóa đơn & thanh toán (upload biên lai), yêu cầu sửa chữa, đánh giá phòng, báo cáo vi phạm, đăng tin tìm trọ.
- **Chủ trọ (`/landlord`):** Tổng quan, quản lý khu trọ, quản lý phòng (thêm/sửa/nhân bản/xóa), duyệt lịch hẹn/yêu cầu thuê, tạo & thanh lý hợp đồng, tạo & thu tiền hóa đơn + xuất CSV, xử lý bảo trì, gửi thông báo hàng loạt cho khách thuê.
- **Admin (`/admin`):** Tổng quan, quản lý người dùng (khóa/mở khóa, xác minh chủ trọ), duyệt bài đăng phòng, quản lý báo cáo vi phạm, danh mục, nội dung, thống kê, cài đặt hệ thống, nhật ký hoạt động.
- **Dùng chung:** Nhắn tin (`/messages`), thông báo (`/notifications`).

---

## 2. CHỨC NĂNG HOẠT ĐỘNG ĐÚNG

- **Tìm kiếm & lọc phòng (`publicController.search`):** Lọc theo từ khóa, phường, khoảng giá, diện tích, loại phòng, số người tối đa, tiện ích và phân trang hoạt động ổn định.
- **Chặn truy cập chưa đăng nhập (`middleware/auth.js`):** Toàn bộ route `/tenant`, `/landlord`, `/admin`, `/profile`, `/messages`, `/notifications` đều chuyển hướng về `/login` khi chưa đăng nhập.
- **Luồng hóa đơn & thanh lý hợp đồng cơ bản:** Tạo hóa đơn gắn với hợp đồng, xuất CSV hóa đơn (`exportInvoicesCSV`), thanh lý hợp đồng (`terminateContract`) có mở lại trạng thái phòng `available`.

---

## 3. CHỨC NĂNG SAI LOGIC

1. **Cho phép đặt lịch / gửi yêu cầu thuê cho phòng đã thuê hoặc chưa duyệt**
   - **Bằng chứng:** `controllers/tenantController.js` (dòng 67–86, `createBooking`).
   - **Vấn đề:** Không kiểm tra `room.status === 'available'` và `room.approvalStatus === 'approved'`. Người thuê vẫn tạo được `Booking` cho phòng đang `rented`, `hidden`, hoặc `pending`.
2. **Cho phép tạo nhiều hợp đồng `active` cho cùng một phòng (Hai người cùng thuê 1 phòng)**
   - **Bằng chứng:** `controllers/landlordController.js` (dòng 190–210, `createContract`).
   - **Vấn đề:** Chỉ kiểm tra `Room.findOne({ _id: roomId, landlord: req.user._id })`, không kiểm tra phòng đã có hợp đồng `active` hay `room.status === 'rented'` chưa.
3. **Chủ trọ duyệt yêu cầu thuê không đồng bộ trạng thái phòng**
   - **Bằng chứng:** `controllers/landlordController.js` (dòng 157–174, `updateBookingStatus`).
   - **Vấn đề:** Khi chủ trọ duyệt yêu cầu thuê (`rental` -> `approved`), hệ thống chỉ gửi `Notification`, không cập nhật trạng thái phòng hoặc từ chối các yêu cầu `pending` khác.
4. **Người thuê hủy lịch hẹn bị gán nhầm trạng thái `rejected`**
   - **Bằng chứng:** `controllers/tenantController.js` (dòng 216–223, `cancelBooking`).
   - **Vấn đề:** Gán `{ status: 'rejected' }` thay vì `'cancelled'`, làm lẫn lộn giữa "người thuê tự hủy" và "chủ trọ từ chối".
5. **Ai cũng có thể đánh giá phòng dù chưa từng thuê**
   - **Bằng chứng:** `controllers/tenantController.js` (dòng 159–170, `createReview`).
   - **Vấn đề:** Không kiểm tra người dùng có hợp đồng hoặc lịch sử thuê phòng đó hay không.

---

## 4. CHỨC NĂNG CHƯA HOÀN THIỆN

- **Giữ chỗ phòng 24h (`tenantController.reserveRoom`, dòng 225–241):** Dùng kiểm tra rồi lưu (`findById` -> `save`) không atomic, dễ xảy ra race condition khi 2 người bấm giữ chỗ cùng lúc; chưa có job tự động giải phóng `reservedBy` sau 24h.
- **Gia hạn hợp đồng (`tenantController.renewContract`, dòng 243–252):** Chưa có bước xác nhận từ phía chủ trọ.
- **Trùng lặp giao diện hồ sơ cá nhân:** Tồn tại nhiều view hồ sơ (`views/public/hoso.ejs`, `views/public/hosocanhan.ejs`, `views/tenant/hoso.ejs`, `views/landlord/hoso.ejs`) dễ gây phân mảnh dữ liệu hiển thị.

---

## 5. CHỨC NĂNG CÒN THIẾU (GAP ANALYSIS)

| Chức năng còn thiếu | Lý do cần có | Người dùng | Module liên quan | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- |
| **Xác thực email / OTP khi quên mật khẩu & đăng ký** | Tránh chiếm đoạt tài khoản và spam tài khoản ảo | Tất cả | `authController` | **CRITICAL** |
| **Ràng buộc chuyển trạng thái phòng & hợp đồng** | Ngăn 2 người thuê cùng 1 phòng, ngăn đặt phòng đã thuê | Chủ trọ, Người thuê | `Booking`, `Contract`, `Room` | **HIGH** |
| **Thanh toán trực tuyến / đối soát tự động** | Hiện mới chỉ upload ảnh biên lai thủ công | Người thuê, Chủ trọ | `Invoice` | **MEDIUM** |
| **Kiểm tra điều kiện xóa phòng** | Ngăn chủ trọ xóa phòng đang có hợp đồng `active` | Chủ trọ | `landlordController.deleteRoom` | **HIGH** |

---

## 6. CÁC TRƯỜNG HỢP NGOẠI LỆ CHƯA ĐƯỢC XỬ LÝ

- **Truy cập ID không hợp lệ (`/rooms/invalid-object-id-123`):** Trả về HTTP 500 (`CastError`) nếu không kiểm tra `mongoose.isValidObjectId` trước khi truy vấn.
- **Gửi form trống / sai định dạng:** Nhiều controller (`createProperty`, `createContract`, `createInvoice`) chưa validate đầu vào bằng schema/validator tập trung trước khi gọi Mongoose `create()`, dễ ném lỗi 500 thô.
- **Gửi nhiều request liên tục (Double Submit / Race Condition):** Chưa có rate-limit và atomic update (`findOneAndUpdate` kèm điều kiện trạng thái) cho đặt phòng/giữ chỗ.

---

## 7. CÁC VẤN ĐỀ LIÊN KẾT DỮ LIỆU

- **Seed vs Model:** `config/seed.js` từng dùng `'admin'`, `'landlord'`, `'tenant'` lệch với enum `['nguoithue', 'chutro', 'quantri']` trong `models/User.js`.
- **Booking ↔ Room ↔ Contract:** Thiếu liên kết tự động cập nhật trạng thái giữa `Booking` được duyệt và `Room` / `Contract`.

---

## 8. ĐỀ XUẤT CẢI THIỆN NGHIỆP VỤ

1. Chuẩn hóa **State Machine** cho `Room` (`available` ↔ `reserved` ↔ `rented` ↔ `hidden`) và `Booking` (`pending` → `approved` / `rejected` / `cancelled`).
2. Dùng `findOneAndUpdate` có điều kiện trạng thái (atomic) cho thao tác giữ chỗ và tạo hợp đồng.
3. Không cho phép xóa phòng (`deleteRoom`) nếu đang tồn tại `Contract` ở trạng thái `active`.

---

## 9. DANH SÁCH ƯU TIÊN KHẮC PHỤC

1. **P0 (Khẩn cấp):** Chặn đặt phòng đã thuê (`createBooking`) và chặn tạo nhiều hợp đồng `active` trên cùng 1 phòng (`createContract`).
2. **P1 (Cao):** Chặn xóa phòng đang có hợp đồng `active`; thêm validation đầu vào cho toàn bộ form `POST`.
3. **P2 (Trung bình):** Tách trạng thái `cancelled` khỏi `rejected` khi người thuê hủy lịch; đồng bộ giao diện hồ sơ cá nhân.
4. **P3 (Thấp):** Chỉ cho phép đánh giá phòng sau khi đã thuê/xem phòng; bổ sung cơ chế gia hạn hợp đồng cần chủ trọ duyệt.
