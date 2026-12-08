const Property = require('../models/Property');
const Room = require('../models/Room');
const Booking = require('../models/Booking');
const Contract = require('../models/Contract');
const Invoice = require('../models/Invoice');
const Maintenance = require('../models/Maintenance');
const User = require('../models/User');
const Notification = require('../models/Notification');
const TenantRecord = require('../models/TenantRecord');
const Setting = require('../models/Setting');

exports.dashboard = async (req, res) => {
  const landlordId = req.user._id;
  const [properties, rooms, bookings, contracts, invoices, maintenances] = await Promise.all([
    Property.find({ landlord: landlordId }).lean(),
    Room.find({ landlord: landlordId }).lean(),
    Booking.find({ landlord: landlordId, status: 'pending' }).populate('room tenant', 'title roomCode fullName phone').lean(),
    Contract.find({ landlord: landlordId, status: 'active' }).lean(),
    Invoice.find({ landlord: landlordId }).lean(),
    Maintenance.find({ landlord: landlordId, status: { $ne: 'resolved' } }).populate('room', 'roomCode').lean()
  ]);

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.totalAmount, 0);
  const unpaidTotal = invoices.filter(i => i.status === 'unpaid').reduce((s, i) => s + i.totalAmount, 0);
  const rentedCount = rooms.filter(r => r.status === 'rented').length;
  const availableCount = rooms.filter(r => r.status === 'available').length;

  const now = new Date();
  const monthlyRevenue = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    const sum = invoices
      .filter(inv => inv.status === 'paid' && inv.createdAt && inv.createdAt.getMonth() === m && inv.createdAt.getFullYear() === y)
      .reduce((s, inv) => s + (inv.totalAmount || 0), 0);
    monthlyRevenue.push({
      label: `T${String(m + 1).padStart(2, '0')}/${String(y).slice(-2)}`,
      millions: Number((sum / 1000000).toFixed(1))
    });
  }

  const propertyOccupancy = properties.map(p => {
    const pRooms = rooms.filter(r => String(r.property) === String(p._id));
    const pRented = pRooms.filter(r => r.status === 'rented').length;
    return { name: p.name, total: pRooms.length, rented: pRented };
  });

  res.render('landlord/tongquan', {
    title: 'Bảng điều khiển Chủ trọ — QNRent',
    stats: {
      properties: properties.length,
      rooms: rooms.length,
      rentedCount,
      availableCount,
      activeContracts: contracts.length,
      pendingBookings: bookings.length,
      totalRevenue,
      unpaidTotal,
      openMaintenance: maintenances.length
    },
    bookings,
    maintenances,
    monthlyRevenue,
    propertyOccupancy
  });
};

exports.properties = async (req, res) => {
  const properties = await Property.find({ landlord: req.user._id }).sort({ createdAt: -1 }).lean();
  res.render('landlord/khutro', {
    title: 'Quản lý Khu trọ & Đơn giá — QNRent',
    properties
  });
};

exports.createProperty = async (req, res) => {
  const { name, ward, address, electricityPrice, waterPrice, internetPrice, trashPrice, description } = req.body;
  await Property.create({
    landlord: req.user._id,
    name,
    ward,
    address,
    electricityPrice: Number(electricityPrice) || 3500,
    waterPrice: Number(waterPrice) || 15000,
    internetPrice: Number(internetPrice) || 100000,
    trashPrice: Number(trashPrice) || 20000,
    description
  });
  req.session.flash = { type: 'success', message: 'Đã thêm khu trọ mới.' };
  res.redirect('/landlord/properties');
};

exports.rooms = async (req, res) => {
  const [rooms, properties] = await Promise.all([
    Room.find({ landlord: req.user._id }).populate('property', 'name').sort({ createdAt: -1 }).lean(),
    Property.find({ landlord: req.user._id }).lean()
  ]);
  res.render('landlord/phongtro', {
    title: 'Quản lý Phòng & Tin đăng — QNRent',
    rooms,
    properties
  });
};

exports.createRoom = async (req, res) => {
  const { propertyId, title, roomCode, roomNumber, price, area, roomType, maxOccupants, amenities, imageUrl, description, ward, address, electricPrice, waterPrice, deposit, distanceToQNU } = req.body;
  const cleanTitle = (title || '').trim();
  const cleanRoomCode = (roomCode || roomNumber || '').trim();
  const numPrice = Number(price);
  const numArea = Number(area);
  const allowedRoomTypes = ['Phòng trọ', 'Chung cư mini', 'Ký túc xá', 'Nhà nguyên căn', 'Ở ghép'];
  const cleanRoomType = (roomType || '').trim() || 'Phòng trọ';

  if (!cleanTitle || !cleanRoomCode || !Number.isFinite(numPrice) || numPrice <= 0 || !Number.isFinite(numArea) || numArea <= 0) {
    req.session.flash = { type: 'error', message: 'Vui lòng nhập đầy đủ tiêu đề, mã phòng, giá thuê (> 0) và diện tích (> 0).' };
    return res.redirect('/landlord/rooms');
  }
  if (!allowedRoomTypes.includes(cleanRoomType)) {
    req.session.flash = { type: 'error', message: 'Loại phòng không hợp lệ.' };
    return res.redirect('/landlord/rooms');
  }

  try {
    let prop = propertyId ? await Property.findOne({ _id: propertyId, landlord: req.user._id }) : null;
    if (!prop) {
      prop = await Property.findOne({ landlord: req.user._id });
      if (!prop) {
        prop = await Property.create({
          landlord: req.user._id,
          name: 'Nhà trọ ' + (req.user.fullName || 'Quy Nhơn Nam'),
          ward: (ward || '').trim() || 'Phường Quy Nhơn Nam',
          address: (address || '').trim() || 'Phường Quy Nhơn Nam, TP. Quy Nhơn',
          electricityPrice: Number(electricPrice) || 3500,
          waterPrice: Number(waterPrice) || 15000
        });
      }
    }
    const uploadedImages = (req.files || []).map(f => '/uploads/' + f.filename);
    const images = uploadedImages.length > 0
      ? uploadedImages
      : (imageUrl ? [imageUrl] : ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80']);

    const setting = await Setting.findOne({ key: 'global' }).lean();
    const requireManualApproval = setting ? setting.requireManualApproval !== false : true;
    const approvalStatus = requireManualApproval ? 'pending' : 'approved';

    const createdRoom = await Room.create({
      property: prop._id,
      landlord: req.user._id,
      title: cleanTitle,
      roomCode: cleanRoomCode,
      ward: (ward || '').trim() || prop.ward,
      address: (address || '').trim() || prop.address,
      price: numPrice,
      area: numArea,
      roomType: cleanRoomType,
      maxOccupants: Number(maxOccupants) || 2,
      amenities: Array.isArray(amenities) ? amenities : (amenities ? amenities.split(',').map(s => s.trim()).filter(Boolean) : []),
      images,
      description: description || '',
      approvalStatus
    });
    if (approvalStatus === 'pending') {
      const admins = await User.find({ role: 'quantri', isActive: true }).select('_id').lean();
      if (admins.length > 0) {
        await Notification.insertMany(
          admins.map(a => ({
            user: a._id,
            title: 'Tin đăng phòng mới chờ duyệt',
            content: `${req.user.fullName || 'Chủ trọ'} vừa đăng phòng "${createdRoom.title}" (${createdRoom.roomCode}) chờ duyệt.`,
            link: '/admin/rooms'
          }))
        );
      }
    }
    req.session.flash = {
      type: 'success',
      message: requireManualApproval ? 'Đã tạo phòng mới và gửi chờ duyệt.' : 'Đã tạo phòng mới và tự động duyệt.'
    };
  } catch (err) {
    req.session.flash = { type: 'error', message: err.message || 'Không thể tạo phòng. Vui lòng kiểm tra lại thông tin.' };
  }
  res.redirect('/landlord/rooms');
};

exports.bookings = async (req, res) => {
  const bookings = await Booking.find({ landlord: req.user._id })
    .populate('room', 'title roomCode price')
    .populate('tenant', 'fullName phone email university')
    .sort({ createdAt: -1 })
    .lean();
  res.render('landlord/lichhen', {
    title: 'Lịch xem & Yêu cầu thuê — QNRent',
    bookings
  });
};

exports.updateBookingStatus = async (req, res) => {
  const { status } = req.body;
  if (!['confirmed', 'rejected', 'completed'].includes(status)) {
    req.session.flash = { type: 'error', message: 'Trạng thái cập nhật không hợp lệ.' };
    return res.redirect('/landlord/bookings');
  }
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, landlord: req.user._id },
    { status },
    { new: true }
  );
  if (booking) {
    if (status === 'confirmed' && booking.type === 'rental') {
      await Booking.updateMany(
        { room: booking.room, _id: { $ne: booking._id }, type: 'rental', status: 'pending' },
        { status: 'rejected' }
      );
    }
    await Notification.create({
      user: booking.tenant,
      title: 'Cập nhật lịch xem / yêu cầu thuê',
      content: `Chủ trọ đã cập nhật trạng thái yêu cầu của bạn thành: ${status}.`,
      link: '/tenant/bookings'
    });
  }
  req.session.flash = { type: 'success', message: 'Đã cập nhật trạng thái yêu cầu.' };
  res.redirect('/landlord/bookings');
};

exports.contracts = async (req, res) => {
  const [contracts, rooms, tenants] = await Promise.all([
    Contract.find({ landlord: req.user._id }).populate('room tenant', 'title roomCode fullName phone').sort({ createdAt: -1 }).lean(),
    Room.find({ landlord: req.user._id, status: 'available' }).lean(),
    User.find({ role: 'nguoithue', isActive: true }).select('fullName email phone').lean()
  ]);
  res.render('landlord/hopdong', {
    title: 'Hợp đồng & Người thuê — QNRent',
    contracts,
    rooms,
    tenants,
    prefillRoomId: req.query.roomId || '',
    prefillTenantId: req.query.tenantId || ''
  });
};

exports.createContract = async (req, res) => {
  const { roomId, tenantId, startDate, endDate, monthlyRent, deposit } = req.body;
  const room = await Room.findOne({ _id: roomId, landlord: req.user._id });
  if (!room) {
    req.session.flash = { type: 'error', message: 'Phòng không hợp lệ.' };
    return res.redirect('/landlord/contracts');
  }
  const existingContract = await Contract.findOne({ room: room._id, status: 'active' });
  if (room.status === 'rented' || existingContract) {
    req.session.flash = { type: 'error', message: 'Phòng này đang có hợp đồng hiệu lực, không thể tạo thêm.' };
    return res.redirect('/landlord/contracts');
  }
  await Contract.create({
    room: room._id,
    property: room.property,
    tenant: tenantId,
    landlord: req.user._id,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    monthlyRent: Number(monthlyRent) || room.price,
    deposit: Number(deposit) || room.price
  });
  await Room.findByIdAndUpdate(room._id, { status: 'rented' });
  req.session.flash = { type: 'success', message: 'Đã tạo hợp đồng thuê phòng.' };
  res.redirect('/landlord/contracts');
};

exports.terminateContract = async (req, res) => {
  const contract = await Contract.findOneAndUpdate(
    { _id: req.params.id, landlord: req.user._id },
    { status: 'ended' }
  );
  if (contract) {
    await Room.findByIdAndUpdate(contract.room, { status: 'available' });
    await Notification.create({
      user: contract.tenant,
      title: 'Thanh lý hợp đồng & Hoàn cọc',
      content: `Hợp đồng thuê phòng đã được thanh lý. Tiền cọc (${new Intl.NumberFormat('vi-VN').format(contract.deposit || 0)} đ) sẽ được đối soát và hoàn trả theo thỏa thuận.`,
      link: '/tenant/contracts'
    });
    const interestedUsers = await User.find({ favorites: contract.room }).select('_id').lean();
    if (interestedUsers.length > 0) {
      await Notification.insertMany(
        interestedUsers.map(u => ({
          user: u._id,
          title: 'Phòng yêu thích vừa mở lại',
          content: 'Một phòng trọ bạn đã lưu yêu thích vừa có khách trả và mở cho thuê lại.',
          link: `/rooms/${contract.room}`
        }))
      );
    }
  }
  req.session.flash = { type: 'success', message: 'Đã thanh lý hợp đồng và mở lại phòng trống.' };
  res.redirect('/landlord/contracts');
};

exports.invoices = async (req, res) => {
  const [invoices, contracts] = await Promise.all([
    Invoice.find({ landlord: req.user._id }).populate('room tenant', 'roomCode title fullName').sort({ createdAt: -1 }).lean(),
    Contract.find({ landlord: req.user._id, status: 'active' }).populate('room property tenant').lean()
  ]);
  res.render('landlord/thanhtoan', {
    title: 'Hóa đơn & Chỉ số điện nước — QNRent',
    invoices,
    contracts
  });
};

exports.createInvoice = async (req, res) => {
  const { contractId, month, oldElec, newElec, oldWater, newWater } = req.body;
  const contract = await Contract.findOne({ _id: contractId, landlord: req.user._id }).populate('property');
  if (!contract) {
    req.session.flash = { type: 'error', message: 'Hợp đồng không hợp lệ.' };
    return res.redirect('/landlord/invoices');
  }
  const oElec = Number(oldElec);
  const nElec = Number(newElec);
  const oWater = Number(oldWater);
  const nWater = Number(newWater);
  if (Number.isNaN(oElec) || Number.isNaN(nElec) || Number.isNaN(oWater) || Number.isNaN(nWater) || nElec < oElec || nWater < oWater) {
    req.session.flash = { type: 'error', message: 'Chỉ số điện/nước mới phải lớn hơn hoặc bằng chỉ số cũ.' };
    return res.redirect('/landlord/invoices');
  }
  const existingInvoice = await Invoice.exists({ contract: contract._id, month });
  if (existingInvoice) {
    req.session.flash = { type: 'error', message: `Hóa đơn kỳ ${month} cho hợp đồng này đã tồn tại.` };
    return res.redirect('/landlord/invoices');
  }
  const prop = contract.property;
  const elecUsed = nElec - oElec;
  const waterUsed = nWater - oWater;
  const elecCost = elecUsed * (prop.electricityPrice || 3500);
  const waterCost = waterUsed * (prop.waterPrice || 15000);
  const serviceCost = (prop.internetPrice || 0) + (prop.trashPrice || 0);
  const totalAmount = contract.monthlyRent + elecCost + waterCost + serviceCost;

  await Invoice.create({
    contract: contract._id,
    room: contract.room,
    tenant: contract.tenant,
    landlord: req.user._id,
    month,
    oldElec: oElec,
    newElec: nElec,
    elecCost,
    oldWater: oWater,
    newWater: nWater,
    waterCost,
    serviceCost,
    roomRent: contract.monthlyRent,
    totalAmount,
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
  });
  await Notification.create({
    user: contract.tenant,
    title: `Hóa đơn tháng ${month} mới`,
    content: `Bạn có hóa đơn mới kỳ ${month} cần thanh toán.`,
    link: '/tenant/invoices'
  });
  req.session.flash = { type: 'success', message: 'Đã phát hành hóa đơn mới.' };
  res.redirect('/landlord/invoices');
};

exports.markInvoicePaid = async (req, res) => {
  await Invoice.findOneAndUpdate(
    { _id: req.params.id, landlord: req.user._id },
    { status: 'paid', paidAt: new Date() }
  );
  req.session.flash = { type: 'success', message: 'Đã xác nhận thu tiền hóa đơn.' };
  res.redirect('/landlord/invoices');
};

exports.maintenance = async (req, res) => {
  const [maintenances, bookings] = await Promise.all([
    Maintenance.find({ landlord: req.user._id })
      .populate('room tenant', 'roomCode title fullName phone')
      .sort({ createdAt: -1 })
      .lean(),
    Booking.find({ landlord: req.user._id })
      .populate('room tenant', 'roomCode title fullName phone')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean()
  ]);
  res.render('landlord/hotro', {
    title: 'Quản lý Sửa chữa — QNRent',
    maintenances,
    bookings
  });
};

exports.updateMaintenance = async (req, res) => {
  await Maintenance.findOneAndUpdate(
    { _id: req.params.id, landlord: req.user._id },
    { status: req.body.status }
  );
  req.session.flash = { type: 'success', message: 'Đã cập nhật tiến độ sửa chữa.' };
  res.redirect('/landlord/maintenance');
};

exports.settings = (req, res) => {
  res.render('landlord/caidat', { title: 'Cài đặt Chủ trọ — QNRent' });
};

exports.deleteRoom = async (req, res) => {
  const activeContract = await Contract.exists({ room: req.params.id, landlord: req.user._id, status: 'active' });
  if (activeContract) {
    req.session.flash = { type: 'error', message: 'Không thể xóa phòng đang có hợp đồng hiệu lực.' };
    return res.redirect('/landlord/rooms');
  }
  await Room.findOneAndDelete({ _id: req.params.id, landlord: req.user._id });
  req.session.flash = { type: 'success', message: 'Đã xóa phòng khỏi danh sách.' };
  res.redirect('/landlord/rooms');
};

exports.showEditRoom = async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, landlord: req.user._id }).lean();
  if (!room) {
    req.session.flash = { type: 'error', message: 'Không tìm thấy phòng.' };
    return res.redirect('/landlord/rooms');
  }
  res.render('landlord/suaphong', {
    title: `Sửa phòng ${room.roomCode} — QNRent`,
    room
  });
};

exports.updateRoom = async (req, res) => {
  const { title, roomCode, price, area, roomType, maxOccupants, status, amenities, description, priceChangeReason } = req.body;
  const room = await Room.findOne({ _id: req.params.id, landlord: req.user._id });
  if (!room) return res.redirect('/landlord/rooms');

  const newPrice = Number(price);
  if (!Number.isNaN(newPrice) && newPrice > 0 && newPrice !== room.price) {
    room.priceHistory = room.priceHistory || [];
    room.priceHistory.push({
      oldPrice: room.price,
      newPrice,
      changedBy: req.user._id,
      reason: (priceChangeReason || '').trim(),
      changedAt: new Date()
    });
  }

  room.title = title;
  room.roomCode = roomCode;
  room.price = Number(price);
  room.area = Number(area);
  room.roomType = roomType;
  room.maxOccupants = Number(maxOccupants) || 2;
  room.status = status || room.status;
  room.amenities = amenities ? amenities.split(',').map(s => s.trim()).filter(Boolean) : [];
  room.description = description || '';

  if (req.files && req.files.length > 0) {
    room.images = req.files.map(f => '/uploads/' + f.filename);
  }
  await room.save();

  req.session.flash = { type: 'success', message: 'Đã cập nhật thông tin phòng.' };
  res.redirect('/landlord/rooms');
};

exports.cloneRoom = async (req, res) => {
  const src = await Room.findOne({ _id: req.params.id, landlord: req.user._id }).lean();
  if (!src) return res.redirect('/landlord/rooms');

  await Room.create({
    property: src.property,
    landlord: req.user._id,
    title: src.title + ' (Bản sao)',
    roomCode: src.roomCode + '-COPY',
    ward: src.ward,
    address: src.address,
    price: src.price,
    area: src.area,
    roomType: src.roomType,
    maxOccupants: src.maxOccupants,
    amenities: src.amenities,
    images: src.images,
    description: src.description,
    approvalStatus: 'pending'
  });
  req.session.flash = { type: 'success', message: 'Đã nhân bản phòng mới (đang chờ duyệt).' };
  res.redirect('/landlord/rooms');
};

exports.broadcastToTenants = async (req, res) => {
  const { title, content } = req.body;
  const activeContracts = await Contract.find({ landlord: req.user._id, status: 'active' }).lean();
  const tenantIds = [...new Set(activeContracts.map(c => c.tenant.toString()))];

  if (tenantIds.length > 0 && title && content) {
    await Notification.insertMany(
      tenantIds.map(tid => ({
        user: tid,
        title: title.trim(),
        content: content.trim(),
        link: '/tenant/contracts'
      }))
    );
    req.session.flash = { type: 'success', message: `Đã gửi thông báo tới ${tenantIds.length} người thuê.` };
  } else {
    req.session.flash = { type: 'error', message: 'Chưa có người thuê đang hoạt động hoặc thiếu nội dung.' };
  }
  res.redirect('/landlord');
};

exports.exportInvoicesCSV = async (req, res) => {
  const invoices = await Invoice.find({ landlord: req.user._id })
    .populate('room tenant', 'roomCode fullName')
    .sort({ createdAt: -1 })
    .lean();

  const escapeCsvCell = (val) => {
    let s = String(val ?? '');
    if (/^[=+\-@]/.test(s)) {
      s = "'" + s;
    }
    return '"' + s.replace(/"/g, '""') + '"';
  };

  const header = 'Ky,Phong,NguoiThue,TienPhong,TienDien,TienNuoc,DichVu,TongCong,TrangThai\n';
  const rows = invoices.map(i =>
    [i.month, i.room?.roomCode || '', i.tenant?.fullName || '', i.roomRent, i.elecCost, i.waterCost, i.serviceCost, i.totalAmount, i.status]
      .map(escapeCsvCell)
      .join(',')
  ).join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="qnrent-invoices.csv"');
  res.send('\uFEFF' + header + rows);
};

exports.posts = async (req, res) => {
  const rooms = await Room.find({ landlord: req.user._id }).sort({ createdAt: -1 }).lean();
  res.render('landlord/tindang', { title: 'Quản lý tin đăng — QNRent', rooms });
};
exports.tenants = async (req, res) => {
  const { q, status } = req.query;
  const filter = { landlord: req.user._id };
  if (status && ['staying', 'moved_out'].includes(status)) {
    filter.residenceStatus = status;
  }
  if (q && q.trim()) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ fullName: rx }, { phone: rx }];
  }

  const [contracts, records, rooms] = await Promise.all([
    Contract.find({ landlord: req.user._id, status: 'active' }).populate('tenant room').lean(),
    TenantRecord.find(filter).populate('room', 'roomCode title').sort({ createdAt: -1 }).lean(),
    Room.find({ landlord: req.user._id }).select('roomCode title').lean()
  ]);

  const maskedRecords = records.map(r => ({
    ...r,
    maskedCccd: r.cccd && r.cccd.length > 4 ? '***' + r.cccd.slice(-4) : '****'
  }));

  res.render('landlord/khachthue', {
    title: 'Quản lý khách thuê & Tạm trú — QNRent',
    contracts,
    records: maskedRecords,
    rooms,
    query: req.query
  });
};

exports.createTenantRecord = async (req, res) => {
  const { fullName, dateOfBirth, cccd, cccdIssueDate, permanentAddress, phone, roomId, startDate, endDate, residenceStatus } = req.body;
  if (!fullName || !cccd || !phone) {
    req.session.flash = { type: 'error', message: 'Vui lòng nhập đầy đủ Họ tên, Số CCCD và Số điện thoại.' };
    return res.redirect('/landlord/tenants');
  }
  await TenantRecord.create({
    landlord: req.user._id,
    room: roomId || null,
    fullName: fullName.trim(),
    dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
    cccd: cccd.trim(),
    cccdIssueDate: cccdIssueDate ? new Date(cccdIssueDate) : undefined,
    permanentAddress: (permanentAddress || '').trim(),
    phone: phone.trim(),
    startDate: startDate ? new Date(startDate) : new Date(),
    endDate: endDate ? new Date(endDate) : undefined,
    residenceStatus: residenceStatus === 'moved_out' ? 'moved_out' : 'staying'
  });
  req.session.flash = { type: 'success', message: 'Đã lưu hồ sơ tạm trú người thuê.' };
  res.redirect('/landlord/tenants');
};

exports.updateTenantRecord = async (req, res) => {
  const { residenceStatus, endDate } = req.body;
  await TenantRecord.findOneAndUpdate(
    { _id: req.params.id, landlord: req.user._id },
    {
      residenceStatus: residenceStatus === 'moved_out' ? 'moved_out' : 'staying',
      endDate: endDate ? new Date(endDate) : undefined
    }
  );
  req.session.flash = { type: 'success', message: 'Đã cập nhật trạng thái lưu trú.' };
  res.redirect('/landlord/tenants');
};
exports.profile = (req, res) => res.render('landlord/hoso', { title: 'Hồ sơ chủ trọ — QNRent' });

exports.toggleRoomStatus = async (req, res) => {
  const room = await Room.findOne({ _id: req.params.id, landlord: req.user._id });
  if (!room) {
    req.session.flash = { type: 'error', message: 'Không tìm thấy phòng.' };
    return res.redirect('/landlord/rooms');
  }
  if (room.status === 'rented') {
    req.session.flash = { type: 'error', message: 'Phòng đang có người thuê, không thể ẩn/mở lại.' };
    return res.redirect('/landlord/rooms');
  }
  if (!['available', 'hidden'].includes(room.status)) {
    req.session.flash = { type: 'error', message: 'Chỉ có thể chuyển đổi trạng thái giữa còn trống và tạm ẩn.' };
    return res.redirect('/landlord/rooms');
  }
  room.status = room.status === 'available' ? 'hidden' : 'available';
  await room.save();
  req.session.flash = {
    type: 'success',
    message: room.status === 'available' ? 'Đã mở lại phòng cho thuê.' : 'Đã đóng/ẩn phòng.'
  };
  res.redirect('/landlord/rooms');
};

exports.exportVacantRoomsCSV = async (req, res) => {
  const rooms = await Room.find({ landlord: req.user._id, status: 'available' })
    .select('roomCode title ward address price areaKm area status')
    .lean();
  const header = 'MaPhong,TieuDe,Phuong,DiaChi,GiaThue,DienTich\n';
  const rows = rooms.map(r =>
    `"${r.roomCode || ''}","${(r.title || '').replace(/"/g, '""')}","${r.ward || ''}","${(r.address || '').replace(/"/g, '""')}",${r.price || 0},${r.area || 0}`
  ).join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="phong-trong-qnrent.csv"');
  res.send('\uFEFF' + header + rows);
};
