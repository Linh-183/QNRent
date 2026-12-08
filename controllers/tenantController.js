const mongoose = require('mongoose');
const User = require('../models/User');
const Room = require('../models/Room');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');
const Contract = require('../models/Contract');
const Invoice = require('../models/Invoice');
const Maintenance = require('../models/Maintenance');
const Review = require('../models/Review');
const Report = require('../models/Report');
const StudentPost = require('../models/StudentPost');

exports.dashboard = async (req, res) => {
  const tenantId = req.user._id;
  const [activeContracts, unpaidInvoices, bookings, maintenances, user] = await Promise.all([
    Contract.find({ tenant: tenantId, status: 'active' }).populate('room property landlord', 'title roomCode name fullName phone').lean(),
    Invoice.find({ tenant: tenantId, status: 'unpaid' }).populate('room', 'title roomCode').lean(),
    Booking.find({ tenant: tenantId }).populate('room', 'title ward price').sort({ createdAt: -1 }).limit(5).lean(),
    Maintenance.find({ tenant: tenantId }).populate('room', 'roomCode').sort({ createdAt: -1 }).limit(5).lean(),
    User.findById(tenantId).populate('favorites').lean()
  ]);

  res.render('tenant/tongquan', {
    title: 'Không gian Sinh viên — QNRent',
    activeContracts,
    unpaidInvoices,
    bookings,
    maintenances,
    favoritesCount: user.favorites ? user.favorites.length : 0
  });
};

exports.favorites = async (req, res) => {
  const user = await User.findById(req.user._id).populate('favorites').lean();
  res.render('tenant/yeuthich', {
    title: 'Phòng đã lưu — QNRent',
    rooms: user.favorites || []
  });
};

exports.toggleFavorite = async (req, res) => {
  const roomId = req.params.roomId;
  if (!mongoose.isValidObjectId(roomId)) {
    req.session.flash = { type: 'error', message: 'Mã phòng không hợp lệ.' };
    return res.redirect(req.get('Referer') || '/tenant/favorites');
  }
  const user = await User.findById(req.user._id);
  const idx = user.favorites.findIndex(id => id.toString() === roomId);
  if (idx > -1) {
    user.favorites.splice(idx, 1);
    req.session.flash = { type: 'success', message: 'Đã bỏ lưu phòng khỏi danh sách.' };
  } else {
    user.favorites.push(roomId);
    req.session.flash = { type: 'success', message: 'Đã lưu phòng vào danh sách yêu thích.' };
  }
  await user.save();
  res.redirect(req.get('Referer') || '/tenant/favorites');
};

exports.bookings = async (req, res) => {
  const bookings = await Booking.find({ tenant: req.user._id })
    .populate('room', 'title ward price roomCode')
    .populate('landlord', 'fullName phone')
    .sort({ createdAt: -1 })
    .lean();

  res.render('tenant/lichhen', {
    title: 'Lịch xem & Yêu cầu thuê — QNRent',
    bookings
  });
};

exports.createBooking = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.roomId)) {
    req.session.flash = { type: 'error', message: 'Mã phòng không hợp lệ.' };
    return res.redirect('/search');
  }
  const room = await Room.findById(req.params.roomId);
  if (!room || room.status !== 'available' || room.approvalStatus !== 'approved') {
    req.session.flash = { type: 'error', message: 'Phòng hiện không khả dụng để đặt lịch hoặc gửi yêu cầu thuê.' };
    return res.redirect('/search');
  }

  const { type, visitDate, message } = req.body;
  await Booking.create({
    type: type === 'rental' ? 'rental' : 'viewing',
    room: room._id,
    tenant: req.user._id,
    landlord: room.landlord,
    visitDate: visitDate ? new Date(visitDate) : undefined,
    message: message || ''
  });

  await Notification.create({
    user: room.landlord,
    title: type === 'rental' ? 'Yêu cầu thuê phòng mới' : 'Lịch hẹn xem phòng mới',
    content: `${req.user.fullName} vừa ${type === 'rental' ? 'gửi yêu cầu thuê' : 'đặt lịch xem'} phòng "${room.title}".`,
    link: '/landlord/bookings'
  });

  req.session.flash = {
    type: 'success',
    message: type === 'rental' ? 'Đã gửi yêu cầu thuê phòng đến chủ trọ.' : 'Đã đặt lịch xem phòng thành công.'
  };
  res.redirect('/tenant/bookings');
};

exports.contracts = async (req, res) => {
  const contracts = await Contract.find({ tenant: req.user._id })
    .populate('room', 'title roomCode address ward')
    .populate('property', 'name electricityPrice waterPrice internetPrice trashPrice')
    .populate('landlord', 'fullName phone')
    .sort({ createdAt: -1 })
    .lean();

  res.render('tenant/hopdong', {
    title: 'Hợp đồng thuê phòng — QNRent',
    contracts
  });
};

exports.invoices = async (req, res) => {
  const invoices = await Invoice.find({ tenant: req.user._id })
    .populate('room', 'title roomCode')
    .sort({ createdAt: -1 })
    .lean();

  res.render('tenant/hoadon', {
    title: 'Hóa đơn & Điện nước — QNRent',
    invoices
  });
};

exports.payInvoice = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.session.flash = { type: 'error', message: 'Mã hóa đơn không hợp lệ.' };
    return res.redirect('/tenant/invoices');
  }
  const update = { status: 'paid', paidAt: new Date() };
  if (req.file) {
    update.receiptImage = '/uploads/' + req.file.filename;
  }
  const invoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, tenant: req.user._id, status: 'unpaid' },
    update,
    { new: true }
  );
  if (!invoice) {
    req.session.flash = { type: 'error', message: 'Hóa đơn không tồn tại hoặc đã được thanh toán.' };
    return res.redirect('/tenant/invoices');
  }
  await Notification.create({
    user: invoice.landlord,
    title: 'Thanh toán hóa đơn',
    content: `${req.user.fullName} đã xác nhận thanh toán hóa đơn kỳ ${invoice.month}.`,
    link: '/landlord/invoices'
  });
  req.session.flash = { type: 'success', message: 'Đã xác nhận thanh toán và lưu biên lai.' };
  res.redirect('/tenant/invoices');
};

exports.maintenance = async (req, res) => {
  const [maintenances, contracts] = await Promise.all([
    Maintenance.find({ tenant: req.user._id }).populate('room', 'title roomCode').sort({ createdAt: -1 }).lean(),
    Contract.find({ tenant: req.user._id, status: 'active' }).populate('room', 'title roomCode landlord').lean()
  ]);

  res.render('tenant/suachua', {
    title: 'Yêu cầu sửa chữa — QNRent',
    maintenances,
    contracts
  });
};

exports.createMaintenance = async (req, res) => {
  const { roomId, title, description, priority } = req.body;
  if (!roomId || !mongoose.isValidObjectId(roomId)) {
    req.session.flash = { type: 'error', message: 'Phòng không hợp lệ.' };
    return res.redirect('/tenant/maintenance');
  }
  const activeContract = await Contract.findOne({ room: roomId, tenant: req.user._id, status: 'active' });
  if (!activeContract) {
    req.session.flash = { type: 'error', message: 'Bạn chỉ có thể gửi yêu cầu sửa chữa cho phòng đang thuê.' };
    return res.redirect('/tenant/maintenance');
  }
  const room = await Room.findById(roomId);
  if (!room) {
    req.session.flash = { type: 'error', message: 'Phòng không hợp lệ.' };
    return res.redirect('/tenant/maintenance');
  }
  await Maintenance.create({
    room: room._id,
    tenant: req.user._id,
    landlord: room.landlord,
    title,
    description,
    priority: priority || 'medium'
  });
  req.session.flash = { type: 'success', message: 'Đã gửi yêu cầu sửa chữa đến chủ trọ.' };
  res.redirect('/tenant/maintenance');
};

exports.createReview = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.roomId)) {
    req.session.flash = { type: 'error', message: 'Mã phòng không hợp lệ.' };
    return res.redirect('/search');
  }
  const hasRentedOrViewed =
    (await Contract.exists({ room: req.params.roomId, tenant: req.user._id })) ||
    (await Booking.exists({ room: req.params.roomId, tenant: req.user._id, status: 'confirmed' }));
  if (!hasRentedOrViewed) {
    req.session.flash = { type: 'error', message: 'Chỉ người đã từng xem hoặc thuê phòng mới có thể đánh giá.' };
    return res.redirect(`/rooms/${req.params.roomId}`);
  }
  const alreadyReviewed = await Review.exists({ room: req.params.roomId, tenant: req.user._id });
  if (alreadyReviewed) {
    req.session.flash = { type: 'error', message: 'Bạn đã đánh giá phòng này rồi.' };
    return res.redirect(`/rooms/${req.params.roomId}`);
  }
  const { rating, comment } = req.body;
  const cleanComment = (comment || '').trim();
  if (!cleanComment) {
    req.session.flash = { type: 'error', message: 'Vui lòng nhập nội dung đánh giá.' };
    return res.redirect(`/rooms/${req.params.roomId}`);
  }
  const numericRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  await Review.create({
    room: req.params.roomId,
    tenant: req.user._id,
    rating: numericRating,
    comment: cleanComment
  });
  req.session.flash = { type: 'success', message: 'Cảm ơn bạn đã gửi đánh giá.' };
  res.redirect(`/rooms/${req.params.roomId}`);
};

exports.createReport = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.roomId)) {
    req.session.flash = { type: 'error', message: 'Mã phòng không hợp lệ.' };
    return res.redirect('/search');
  }
  await Report.create({
    reporter: req.user._id,
    targetRoom: req.params.roomId,
    reason: req.body.reason || 'Thông tin không chính xác'
  });
  req.session.flash = { type: 'success', message: 'Đã gửi báo cáo vi phạm đến quản trị viên.' };
  res.redirect(`/rooms/${req.params.roomId}`);
};

exports.profile = (req, res) => {
  res.render('tenant/hoso', { title: 'Hồ sơ cá nhân — QNRent' });
};

exports.updateProfile = async (req, res) => {
  const { fullName, phone, university } = req.body;
  await User.findByIdAndUpdate(req.user._id, { fullName, phone, university });
  req.session.flash = { type: 'success', message: 'Đã cập nhật hồ sơ cá nhân.' };
  res.redirect('/tenant/profile');
};

exports.createStudentPost = async (req, res) => {
  const { title, ward, budget, roomType, description, contactPhone } = req.body;
  await StudentPost.create({
    author: req.user._id,
    title,
    ward,
    budget: Number(budget) || 2000000,
    roomType: roomType || 'Phòng trọ',
    description,
    contactPhone: contactPhone || req.user.phone || ''
  });
  req.session.flash = { type: 'success', message: 'Đã đăng bài tìm trọ thành công.' };
  res.redirect('/student-posts');
};

exports.closeStudentPost = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.session.flash = { type: 'error', message: 'Mã bài đăng không hợp lệ.' };
    return res.redirect('/student-posts');
  }
  await StudentPost.findOneAndUpdate(
    { _id: req.params.id, author: req.user._id },
    { status: 'closed' }
  );
  req.session.flash = { type: 'success', message: 'Đã đóng bài tìm trọ.' };
  res.redirect('/student-posts');
};

exports.cancelBooking = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.session.flash = { type: 'error', message: 'Mã lịch hẹn không hợp lệ.' };
    return res.redirect('/tenant/bookings');
  }
  await Booking.findOneAndUpdate(
    { _id: req.params.id, tenant: req.user._id, status: 'pending' },
    { status: 'cancelled' }
  );
  req.session.flash = { type: 'success', message: 'Đã hủy lịch hẹn.' };
  res.redirect('/tenant/bookings');
};

exports.signContract = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.session.flash = { type: 'error', message: 'Mã hợp đồng không hợp lệ.' };
    return res.redirect('/tenant/contracts');
  }
  const contract = await Contract.findOneAndUpdate(
    { _id: req.params.id, tenant: req.user._id, status: 'active' },
    { $set: { tenantSignedAt: new Date() } },
    { new: true }
  );
  if (contract) {
    await Notification.create({
      user: contract.landlord,
      title: 'Hợp đồng đã được ký xác nhận',
      content: `${req.user.fullName} đã ký xác nhận hợp đồng thuê phòng.`,
      link: '/landlord/contracts'
    });
    req.session.flash = { type: 'success', message: 'Đã ký xác nhận hợp đồng thành công.' };
  }
  res.redirect('/tenant/contracts');
};

exports.renewContract = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.session.flash = { type: 'error', message: 'Mã hợp đồng không hợp lệ.' };
    return res.redirect('/tenant/contracts');
  }
  const contract = await Contract.findOne({ _id: req.params.id, tenant: req.user._id, status: 'active' }).populate('room', 'title roomCode');
  if (!contract) {
    req.session.flash = { type: 'error', message: 'Không tìm thấy hợp đồng đang hoạt động.' };
    return res.redirect('/tenant/contracts');
  }
  await Notification.create({
    user: contract.landlord,
    title: 'Yêu cầu gia hạn hợp đồng',
    content: `${req.user.fullName} đề nghị gia hạn hợp đồng phòng "${contract.room?.title || contract.room?.roomCode || ''}" thêm 6 tháng.`,
    link: '/landlord/contracts'
  });
  req.session.flash = { type: 'success', message: 'Đã gửi yêu cầu gia hạn hợp đồng đến chủ trọ.' };
  res.redirect('/tenant/contracts');
};
