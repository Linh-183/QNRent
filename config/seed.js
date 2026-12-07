const User = require('../models/User');
const Property = require('../models/Property');
const Room = require('../models/Room');
const Booking = require('../models/Booking');
const Contract = require('../models/Contract');
const Invoice = require('../models/Invoice');
const Maintenance = require('../models/Maintenance');
const Review = require('../models/Review');
const Report = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');

async function seedIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) return;

  console.log('Seeding QNRent database with Quy Nhơn sample data...');

  const admin = await User.create({
    fullName: 'Quản trị viên QNRent',
    email: 'admin@qnrent.vn',
    password: '123456',
    phone: '0905 000 111',
    role: 'quantri',
    isVerified: true
  });

  const landlord1 = await User.create({
    fullName: 'Nguyễn Minh Tuấn',
    email: 'chutro1@qnrent.vn',
    password: '123456',
    phone: '0914 234 567',
    role: 'chutro',
    isVerified: true
  });

  const landlord2 = await User.create({
    fullName: 'Trần Thị Thu Hà',
    email: 'chutro2@qnrent.vn',
    password: '123456',
    phone: '0935 678 901',
    role: 'chutro',
    isVerified: false
  });

  const tenant1 = await User.create({
    fullName: 'Lê Hoàng Nam',
    email: 'sinhvien1@qnrent.vn',
    password: '123456',
    phone: '0987 111 222',
    role: 'nguoithue',
    university: 'Đại học Quy Nhơn',
    isVerified: true
  });

  const tenant2 = await User.create({
    fullName: 'Phạm Ngọc Ánh',
    email: 'sinhvien2@qnrent.vn',
    password: '123456',
    phone: '0976 333 444',
    role: 'nguoithue',
    university: 'Đại học FPT Quy Nhơn',
    isVerified: true
  });

  const prop1 = await Property.create({
    landlord: landlord1._id,
    name: 'Khu trọ An Phú - Ghềnh Ráng',
    ward: 'Ghềnh Ráng',
    address: '42 Hàn Mặc Tử, P. Ghềnh Ráng, TP. Quy Nhơn',
    electricityPrice: 3500,
    waterPrice: 15000,
    internetPrice: 100000,
    trashPrice: 20000,
    description: 'Cách ĐH Quy Nhơn 5 phút đi bộ, khu vực yên tĩnh, an ninh 24/7.'
  });

  const prop2 = await Property.create({
    landlord: landlord1._id,
    name: 'Nhà trọ Biển Xanh - Nguyễn Văn Cừ',
    ward: 'Nguyễn Văn Cừ',
    address: '118 Nguyễn Văn Cừ, P. Nguyễn Văn Cừ, TP. Quy Nhơn',
    electricityPrice: 3800,
    waterPrice: 16000,
    internetPrice: 120000,
    trashPrice: 25000,
    description: 'Gần biển, gần siêu thị Go!, phòng mới xây có ban công thoáng mát.'
  });

  const prop3 = await Property.create({
    landlord: landlord2._id,
    name: 'Ký túc xá Tư nhân Ngô Mây',
    ward: 'Ngô Mây',
    address: '75 Ngô Mây, P. Ngô Mây, TP. Quy Nhơn',
    electricityPrice: 3500,
    waterPrice: 14000,
    internetPrice: 80000,
    trashPrice: 15000,
    description: 'Ngay trung tâm sinh viên Ngô Mây, đầy đủ nội thất cơ bản.'
  });

  const rooms = await Room.insertMany([
    {
      property: prop1._id,
      landlord: landlord1._id,
      title: 'Phòng Studio Ban Công Gần ĐH Quy Nhơn',
      roomCode: 'AP-101',
      ward: 'Ghềnh Ráng',
      address: prop1.address,
      price: 2800000,
      area: 24,
      roomType: 'Chung cư mini',
      maxOccupants: 2,
      status: 'rented',
      approvalStatus: 'approved',
      amenities: ['Điều hòa', 'Nóng lạnh', 'Wifi', 'Ban công', 'Giữ xe', 'Giờ giấc tự do'],
      images: [
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80'
      ],
      description: 'Phòng thiết kế tối giản, ánh sáng tự nhiên, đầy đủ giường, tủ, bàn học và kệ bếp riêng.',
      featured: true
    },
    {
      property: prop1._id,
      landlord: landlord1._id,
      title: 'Phòng Trọ Gác Lửng Thoáng Mát Hàn Mặc Tử',
      roomCode: 'AP-102',
      ward: 'Ghềnh Ráng',
      address: prop1.address,
      price: 2200000,
      area: 20,
      roomType: 'Phòng trọ',
      maxOccupants: 2,
      status: 'available',
      approvalStatus: 'approved',
      amenities: ['Wifi', 'Nóng lạnh', 'Gác lửng', 'Giữ xe', 'Camera an ninh'],
      images: [
        'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80'
      ],
      description: 'Phòng có gác lửng rộng, phù hợp 2 bạn sinh viên ở ghép tiết kiệm chi phí.',
      featured: true
    },
    {
      property: prop2._id,
      landlord: landlord1._id,
      title: 'Căn Hộ Mini View Biển Nguyễn Văn Cừ',
      roomCode: 'BX-201',
      ward: 'Nguyễn Văn Cừ',
      address: prop2.address,
      price: 3900000,
      area: 30,
      roomType: 'Chung cư mini',
      maxOccupants: 3,
      status: 'available',
      approvalStatus: 'approved',
      amenities: ['Điều hòa', 'Nóng lạnh', 'Máy giặt', 'Tủ lạnh', 'Wifi', 'Ban công', 'Thang máy'],
      images: [
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80'
      ],
      description: 'Không gian sống chuẩn hiện đại, cách bãi biển Quy Nhơn 400m, phù hợp sinh viên năm cuối hoặc nhóm bạn.',
      featured: true
    },
    {
      property: prop2._id,
      landlord: landlord1._id,
      title: 'Phòng Tiêu Chuẩn Có Cửa Sổ Lớn',
      roomCode: 'BX-202',
      ward: 'Nguyễn Văn Cừ',
      address: prop2.address,
      price: 2500000,
      area: 22,
      roomType: 'Phòng trọ',
      maxOccupants: 2,
      status: 'available',
      approvalStatus: 'approved',
      amenities: ['Điều hòa', 'Wifi', 'Giữ xe', 'Giờ giấc tự do'],
      images: [
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80'
      ],
      description: 'Phòng sạch sẽ, cách âm tốt, có khu phơi đồ riêng trên sân thượng.',
      featured: false
    },
    {
      property: prop3._id,
      landlord: landlord2._id,
      title: 'Giường Ký Túc Xá Cao Cấp Trung Tâm Ngô Mây',
      roomCode: 'NM-301',
      ward: 'Ngô Mây',
      address: prop3.address,
      price: 1500000,
      area: 18,
      roomType: 'Ký túc xá',
      maxOccupants: 4,
      status: 'available',
      approvalStatus: 'approved',
      amenities: ['Điều hòa', 'Wifi', 'Tủ cá nhân', 'Bàn học', 'Giữ xe'],
      images: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80'
      ],
      description: 'Bao gồm điện nước cơ bản, mỗi giường có rèm che và ổ cắm riêng.',
      featured: true
    },
    {
      property: prop3._id,
      landlord: landlord2._id,
      title: 'Phòng Trọ Mới Sơn Sửa Đường Ngô Mây',
      roomCode: 'NM-302',
      ward: 'Ngô Mây',
      address: prop3.address,
      price: 2100000,
      area: 19,
      roomType: 'Phòng trọ',
      maxOccupants: 2,
      status: 'available',
      approvalStatus: 'pending',
      amenities: ['Wifi', 'Nóng lạnh', 'Giữ xe'],
      images: [
        'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1000&q=80'
      ],
      description: 'Phòng vừa hoàn thiện, đang chờ quản trị viên duyệt tin.',
      featured: false
    }
  ]);

  await User.findByIdAndUpdate(tenant1._id, { favorites: [rooms[1]._id, rooms[2]._id] });

  const contract1 = await Contract.create({
    room: rooms[0]._id,
    property: prop1._id,
    tenant: tenant1._id,
    landlord: landlord1._id,
    startDate: new Date('2026-09-01'),
    endDate: new Date('2027-08-31'),
    monthlyRent: 2800000,
    deposit: 2800000,
    status: 'active'
  });

  await Invoice.insertMany([
    {
      contract: contract1._id,
      room: rooms[0]._id,
      tenant: tenant1._id,
      landlord: landlord1._id,
      month: '10/2026',
      oldElec: 120,
      newElec: 180,
      elecCost: 210000,
      oldWater: 24,
      newWater: 29,
      waterCost: 75000,
      serviceCost: 120000,
      roomRent: 2800000,
      totalAmount: 3205000,
      status: 'paid',
      paidAt: new Date('2026-11-03')
    },
    {
      contract: contract1._id,
      room: rooms[0]._id,
      tenant: tenant1._id,
      landlord: landlord1._id,
      month: '11/2026',
      oldElec: 180,
      newElec: 245,
      elecCost: 227500,
      oldWater: 29,
      newWater: 34,
      waterCost: 75000,
      serviceCost: 120000,
      roomRent: 2800000,
      totalAmount: 3222500,
      status: 'unpaid'
    }
  ]);

  await Booking.create({
    type: 'viewing',
    room: rooms[2]._id,
    tenant: tenant2._id,
    landlord: landlord1._id,
    visitDate: new Date('2026-12-08T09:30:00'),
    message: 'Em muốn xem phòng vào sáng thứ Ba ạ.',
    status: 'pending'
  });

  await Maintenance.create({
    room: rooms[0]._id,
    tenant: tenant1._id,
    landlord: landlord1._id,
    title: 'Vòi nước bồn rửa hơi rỉ nhẹ',
    description: 'Nhờ anh Tuấn kiểm tra giúp em ron cao su ở vòi nước bồn rửa mặt.',
    priority: 'medium',
    status: 'open'
  });

  await Review.create({
    room: rooms[0]._id,
    tenant: tenant1._id,
    rating: 5,
    comment: 'Phòng rất thoáng, chủ trọ thân thiện và hỗ trợ nhanh.'
  });

  await Report.create({
    reporter: tenant2._id,
    targetRoom: rooms[4]._id,
    reason: 'Kiểm tra lại thông tin giá điện nước thực tế tại khu trọ.',
    status: 'open'
  });

  await ActivityLog.create({
    actor: admin._id,
    actorName: admin.fullName,
    role: 'admin',
    action: 'Khởi tạo dữ liệu mẫu hệ thống QNRent',
    target: 'Database Seed'
  });
}

module.exports = seedIfEmpty;
