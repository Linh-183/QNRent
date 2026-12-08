const User = require('../models/User');
const Room = require('../models/Room');
const Contract = require('../models/Contract');
const Report = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const Setting = require('../models/Setting');
const ContentItem = require('../models/ContentItem');
const Category = require('../models/Category');

exports.dashboard = async (req, res) => {
  const [totalUsers, landlords, tenants, totalRooms, pendingRooms, activeContracts, openReports, wardDistribution, recentPendingRooms, recentOpenReports] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: { $in: ['landlord', 'chutro'] } }),
    User.countDocuments({ role: { $in: ['tenant', 'nguoithue'] } }),
    Room.countDocuments(),
    Room.countDocuments({ approvalStatus: 'pending' }),
    Contract.countDocuments({ status: 'active' }),
    Report.countDocuments({ status: 'open' }),
    Room.aggregate([
      { $group: { _id: '$ward', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Room.find({ approvalStatus: 'pending' }).sort({ createdAt: -1 }).limit(5).lean(),
    Report.find({ status: 'open' }).sort({ createdAt: -1 }).limit(5).lean()
  ]);

  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const [recentUsers, recentRooms] = await Promise.all([
    User.find({ createdAt: { $gte: sixMonthsAgo } }).select('createdAt').lean(),
    Room.find({ createdAt: { $gte: sixMonthsAgo } }).select('createdAt').lean()
  ]);

  const monthlyGrowth = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    const count = recentUsers.filter(u => u.createdAt.getMonth() === m && u.createdAt.getFullYear() === y).length
      + recentRooms.filter(r => r.createdAt.getMonth() === m && r.createdAt.getFullYear() === y).length;
    monthlyGrowth.push({ label: `T${String(m + 1).padStart(2, '0')}/${String(y).slice(-2)}`, count });
  }

  res.render('admin/tongquan', {
    title: 'Quản trị Hệ thống — QNRent',
    stats: { totalUsers, landlords, tenants, totalRooms, pendingRooms, activeContracts, openReports },
    wardDistribution,
    recentPendingRooms,
    recentOpenReports,
    monthlyGrowth
  });
};

exports.users = async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).lean();
  res.render('admin/nguoidung', {
    title: 'Quản lý Tài khoản & Xác minh — QNRent',
    users
  });
};

exports.verifyLandlord = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isVerified: true }, { new: true });
  if (user) {
    await ActivityLog.create({
      actor: req.user._id,
      actorName: req.user.fullName,
      role: 'admin',
      action: 'Xác minh chủ trọ',
      target: user.email
    });
  }
  req.session.flash = { type: 'success', message: 'Đã xác minh tài khoản chủ trọ.' };
  res.redirect('/admin/users');
};

exports.toggleUserActive = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (user && user.role !== 'quantri') {
    user.isActive = !user.isActive;
    await user.save();
    req.session.flash = { type: 'success', message: `Đã ${user.isActive ? 'mở khóa' : 'khóa'} tài khoản.` };
  }
  res.redirect('/admin/users');
};

exports.rooms = async (req, res) => {
  const rooms = await Room.find({ approvalStatus: 'pending' })
    .populate('landlord', 'fullName isVerified')
    .populate('property', 'name')
    .sort({ createdAt: -1 })
    .lean();
  res.render('admin/duyettin', {
    title: 'Duyệt Tin đăng & Danh mục — QNRent',
    rooms
  });
};

exports.updateRoomApproval = async (req, res) => {
  const approvalStatus = req.body.approvalStatus || req.body.status;
  if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
    req.session.flash = { type: 'error', message: 'Trạng thái duyệt không hợp lệ.' };
    return res.redirect('/admin/rooms');
  }
  const room = await Room.findByIdAndUpdate(req.params.id, { approvalStatus }, { new: true });
  if (room) {
    await ActivityLog.create({
      actor: req.user._id,
      actorName: req.user.fullName,
      role: 'admin',
      action: `Cập nhật duyệt phòng (${approvalStatus})`,
      target: room.title
    });
    await Notification.create({
      user: room.landlord,
      title: 'Cập nhật duyệt tin đăng',
      content: `Phòng "${room.title}" đã được chuyển trạng thái: ${approvalStatus}.`,
      link: '/landlord/rooms'
    });
  }
  req.session.flash = { type: 'success', message: 'Đã cập nhật trạng thái duyệt tin.' };
  res.redirect('/admin/rooms');
};

exports.reports = async (req, res) => {
  const reports = await Report.find()
    .populate('reporter', 'fullName email')
    .populate('targetRoom', 'title ward')
    .sort({ createdAt: -1 })
    .lean();
  res.render('admin/baocao', {
    title: 'Báo cáo Vi phạm & Khiếu nại — QNRent',
    reports
  });
};

exports.updateReportStatus = async (req, res) => {
  const { status } = req.body;
  if (!['open', 'resolved', 'dismissed'].includes(status)) {
    req.session.flash = { type: 'error', message: 'Trạng thái báo cáo không hợp lệ.' };
    return res.redirect('/admin/reports');
  }
  await Report.findByIdAndUpdate(req.params.id, { status });
  req.session.flash = { type: 'success', message: 'Đã xử lý báo cáo vi phạm.' };
  res.redirect('/admin/reports');
};

exports.logs = async (req, res) => {
  const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(50).lean();
  res.render('admin/nhatky', {
    title: 'Nhật ký Hoạt động — QNRent',
    logs
  });
};

exports.landlords = async (req, res) => {
  const landlords = await User.find({ role: 'chutro' }).sort({ createdAt: -1 }).lean();
  res.render('admin/chutro', { title: 'Quản lý chủ trọ — QNRent', landlords });
};
exports.categories = async (req, res) => {
  const [byType, byWard, customCategories] = await Promise.all([
    Room.aggregate([{ $group: { _id: '$roomType', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Room.aggregate([{ $group: { _id: '$ward', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Category.find().sort({ createdAt: -1 }).lean()
  ]);
  res.render('admin/danhmuc', { title: 'Quản lý danh mục — QNRent', byType, byWard, customCategories });
};

exports.createCategory = async (req, res) => {
  const { name, group } = req.body;
  if (name && name.trim()) {
    await Category.create({ name: name.trim(), group: group || 'amenity' });
    req.session.flash = { type: 'success', message: 'Đã thêm danh mục mới.' };
  }
  res.redirect('/admin/categories');
};

exports.deleteCategory = async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  req.session.flash = { type: 'success', message: 'Đã xóa danh mục.' };
  res.redirect('/admin/categories');
};

exports.content = async (req, res) => {
  const contents = await ContentItem.find().sort({ createdAt: -1 }).lean();
  res.render('admin/noidung', { title: 'Quản lý nội dung — QNRent', contents });
};

exports.createContent = async (req, res) => {
  const { title, type, summary } = req.body;
  if (title && title.trim()) {
    await ContentItem.create({ title: title.trim(), type: type || 'article', summary: summary || '' });
    req.session.flash = { type: 'success', message: 'Đã thêm nội dung mới.' };
  }
  res.redirect('/admin/content');
};

exports.deleteContent = async (req, res) => {
  await ContentItem.findByIdAndDelete(req.params.id);
  req.session.flash = { type: 'success', message: 'Đã xóa nội dung.' };
  res.redirect('/admin/content');
};

exports.analytics = async (req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [priceStats, wardStats, newUsersCount] = await Promise.all([
    Room.aggregate([{ $group: { _id: null, avgPrice: { $avg: '$price' } } }]),
    Room.aggregate([
      { $group: { _id: '$ward', count: { $sum: 1 }, avgPrice: { $avg: '$price' } } },
      { $sort: { count: -1 } }
    ]),
    User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
  ]);
  const avgPrice = priceStats[0]?.avgPrice ? Math.round(priceStats[0].avgPrice) : 0;
  res.render('admin/thongke', {
    title: 'Thống kê báo cáo — QNRent',
    avgPrice,
    wardStats,
    newUsersCount
  });
};

exports.settings = async (req, res) => {
  const [logs, setting] = await Promise.all([
    ActivityLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    Setting.findOne({ key: 'global' }).lean()
  ]);
  res.render('admin/caidat', { title: 'Cài đặt hệ thống — QNRent', logs, setting: setting || {} });
};

exports.updateSettings = async (req, res) => {
  const { siteName, requireManualApproval, requireUtilityPrices } = req.body;
  await Setting.findOneAndUpdate(
    { key: 'global' },
    {
      siteName: siteName || 'QNRent — Nhà trọ Sinh viên Quy Nhơn',
      requireManualApproval: requireManualApproval === 'on',
      requireUtilityPrices: requireUtilityPrices === 'on'
    },
    { upsert: true, new: true }
  );
  req.session.flash = { type: 'success', message: 'Đã lưu cấu hình hệ thống.' };
  res.redirect('/admin/settings');
};
