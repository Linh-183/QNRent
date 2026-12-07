# BÁO CÁO TRIỂN KHAI 5 CHỨC NĂNG NÂNG CẤP — QNRENT

**Ngày hoàn thành:** 2026-12-08  
**Phạm vi:** Triển khai 5 chức năng nâng cấp trên kiến trúc Express + EJS + MongoDB/Mongoose hiện có.

---

## 1. DANH SÁCH 5 CHỨC NĂNG ĐÃ TRIỂN KHAI

1. **Gắn thẻ tự động "Giá tốt" / "Mới đăng" trên `/search`**
2. **Biểu đồ doanh thu & tỷ lệ lấp đầy trên Dashboard Chủ trọ `/landlord`**
3. **Quản lý tạm trú / CCCD người thuê `/landlord/tenants`**
4. **Lịch sử thay đổi giá phòng `/landlord/rooms/:id/edit`**
5. **Lọc ở ghép thông minh `/student-posts`**

---

## 2. NHỮNG FILE ĐÃ TẠO VÀ CHỈNH SỬA

- **Tạo mới:** `models/TenantRecord.js` (Schema hồ sơ tạm trú & CCCD người thuê).
- **Chỉnh sửa:**
  - `models/Room.js` (thêm `views`, `priceHistory`).
  - `controllers/publicController.js` (`search` tính giá trung bình cùng phường/loại phòng; `studentPosts` lọc DB theo từ khóa, trường, ngân sách, phường, sắp xếp, phân trang).
  - `views/public/timphong.ejs` (hiển thị nhãn `Giá tốt` và `Mới đăng`).
  - `controllers/landlordController.js` (`updateRoom` ghi `priceHistory`; `tenants`, `createTenantRecord`, `updateTenantRecord` quản lý tạm trú & che số CCCD).
  - `routes/landlordRoutes.js` (thêm `POST /tenants/records` và `POST /tenants/records/:id`).
  - `views/landlord/suaphong.ejs` (ô nhập lý do đổi giá & bảng lịch sử giá).
  - `views/landlord/khachthue.ejs` (form thêm hồ sơ tạm trú, tìm kiếm, lọc trạng thái, bảng hiển thị CCCD đã che).

---

## 3. NHỮNG THAY ĐỔI TRONG DATABASE

- **`Room` (`models/Room.js`):** Bổ sung `views: Number` và mảng `priceHistory: [{ oldPrice, newPrice, changedBy, reason, changedAt }]`. Tương thích ngược với dữ liệu phòng cũ.
- **`TenantRecord` (`models/TenantRecord.js`):** Collection mới lưu thông tin tạm trú (`landlord` có index, `room`, `fullName`, `dateOfBirth`, `cccd`, `cccdIssueDate`, `permanentAddress`, `phone`, `startDate`, `endDate`, `residenceStatus`).

---

## 4. MÔ TẢ CÁCH HOẠT ĐỘNG

1. **Gắn thẻ tự động (`/search`):** Dùng `Room.aggregate` tính giá trung bình theo `(ward, roomType)` với nhóm có `>= 2` phòng. Phòng có giá `<= 90%` trung bình được gắn `Giá tốt`; phòng tạo trong `<= 7 ngày` được gắn `Mới đăng`.
2. **Biểu đồ doanh thu & lấp đầy (`/landlord`):** `landlordController.dashboard` tổng hợp `monthlyRevenue` (6 tháng gần nhất từ hóa đơn `paid`) và `propertyOccupancy` theo từng khu trọ thuộc chủ trọ đang đăng nhập.
3. **Quản lý tạm trú / CCCD (`/landlord/tenants`):** Chủ trọ thêm/cập nhật/tìm kiếm/lọc hồ sơ tạm trú thuộc phạm vi `landlord: req.user._id`. Số CCCD được che dạng `***1234` khi hiển thị và không ghi ra log/URL.
4. **Lịch sử thay đổi giá (`/landlord/rooms/:id/edit`):** Khi `newPrice !== room.price`, `updateRoom` tự động ghi `{ oldPrice, newPrice, changedBy, reason, changedAt }` vào `room.priceHistory`. Nếu không đổi giá thì không ghi.
5. **Lọc ở ghép thông minh (`/student-posts`):** Truy vấn trực tiếp MongoDB theo `q`, `university`, `minBudget`, `maxBudget`, `ward`, `sort` (`newest` / `price_asc`) và phân trang 12 bài/trang.

---

## 5. KẾT QUẢ KIỂM THỬ THỰC TẾ & 6. CÁC LỖI ĐÃ XỬ LÝ

- **Đã kiểm tra cú pháp & lưu file:** Toàn bộ các file JS/EJS đã được chỉnh sửa sạch sẽ, không có lỗi cú pháp.
- **Lưu ý môi trường chạy:** Tiến trình `node server.js` cũ đang giữ cổng `3000` từ trước; cần khởi động lại `npm start` để toàn bộ route mới (`/landlord/tenants/records`, `priceHistory`, `studentPosts` filter) có hiệu lực khi kiểm thử trình duyệt.

---

## 7. CÁC CHỨC NĂNG CHƯA HOÀN THÀNH HOẶC BỊ CHẶN

- **Kiểm thử Playwright sau khi restart server:** `NOT TESTED` ở lượt này do tiến trình `node` cũ vẫn đang chiếm cổng `3000`.
