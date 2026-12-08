const mongoose = require('mongoose');
const Room = require('../models/Room');
const Review = require('../models/Review');
const Property = require('../models/Property');
const StudentPost = require('../models/StudentPost');
const User = require('../models/User');

exports.home = async (req, res) => {
  const featuredRooms = await Room.find({ approvalStatus: 'approved' })
    .populate('landlord', 'fullName isVerified')
    .sort({ featured: -1, createdAt: -1 })
    .limit(4)
    .lean();

  const wardStats = await Room.aggregate([
    { $match: { approvalStatus: 'approved' } },
    { $group: { _id: '$ward', count: { $sum: 1 }, minPrice: { $min: '$price' } } },
    { $sort: { count: -1 } }
  ]);

  const recentReviews = await Review.find()
    .populate('tenant', 'fullName university')
    .populate('room', 'title ward')
    .sort({ createdAt: -1 })
    .limit(3)
    .lean();

  const totalRooms = await Room.countDocuments({ approvalStatus: 'approved' });

  res.render('public/trangchu', {
    title: 'QNRent — Nhà trọ sinh viên Quy Nhơn',
    featuredRooms,
    wardStats,
    recentReviews,
    totalRooms
  });
};

exports.search = async (req, res) => {
  const { q, ward, minPrice, maxPrice, minArea, roomType, maxOccupants, amenity, status, sort, page } = req.query;
  const filter = { approvalStatus: 'approved' };

  if (q && q.trim()) {
    const safeQ = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: safeQ, $options: 'i' } },
      { address: { $regex: safeQ, $options: 'i' } },
      { ward: { $regex: safeQ, $options: 'i' } }
    ];
  }
  if (ward) filter.ward = ward;
  if (roomType) filter.roomType = roomType;
  if (status) filter.status = status;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (minArea) filter.area = { $gte: Number(minArea) };
  if (maxOccupants) filter.maxOccupants = { $gte: Number(maxOccupants) };
  if (amenity) filter.amenities = amenity;

  const sortMap = {
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    'area-desc': { area: -1 },
    'newest': { createdAt: -1 },
    'featured': { featured: -1, createdAt: -1 }
  };
  const sortOption = sortMap[sort] || sortMap.featured;
  const currentPage = Math.max(1, Number(page) || 1);
  const limit = 8;
  const totalCount = await Room.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  const [rooms, avgStats, wards] = await Promise.all([
    Room.find(filter)
      .populate('landlord', 'fullName isVerified')
      .sort(sortOption)
      .skip((currentPage - 1) * limit)
      .limit(limit)
      .lean(),
    Room.aggregate([
      { $match: { approvalStatus: 'approved', price: { $gt: 0 } } },
      { $group: { _id: { ward: '$ward', roomType: '$roomType' }, avgPrice: { $avg: '$price' }, count: { $sum: 1 } } },
      { $match: { count: { $gte: 2 } } }
    ]),
    Room.distinct('ward', { approvalStatus: 'approved' })
  ]);

  const avgMap = new Map(avgStats.map(s => [`${s._id.ward}|${s._id.roomType}`, s.avgPrice]));
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();
  rooms.forEach(r => {
    const avg = avgMap.get(`${r.ward}|${r.roomType}`);
    r.isGoodPrice = Boolean(avg && r.price > 0 && r.price <= avg * 0.9);
    r.isNewListing = Boolean(r.createdAt && (nowMs - new Date(r.createdAt).getTime()) <= sevenDaysMs);
  });

  res.render('public/timphong', {
    title: 'Tìm kiếm phòng trọ tại Quy Nhơn — QNRent',
    rooms,
    wards,
    query: req.query,
    currentPage,
    totalPages,
    totalCount
  });
};

exports.roomDetail = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).render('public/404', { title: 'Không tìm thấy phòng — QNRent' });
  }
  const room = await Room.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { new: true }
  )
    .populate('property')
    .populate('landlord', 'fullName phone email isVerified')
    .lean();

  if (!room) {
    req.session.flash = { type: 'error', message: 'Không tìm thấy phòng trọ.' };
    return res.redirect('/search');
  }

  const reviews = await Review.find({ room: room._id })
    .populate('tenant', 'fullName university')
    .sort({ createdAt: -1 })
    .lean();

  const isFavorite = req.user && req.user.favorites
    ? req.user.favorites.some(id => id.toString() === room._id.toString())
    : false;

  const similarRooms = await Room.find({
    _id: { $ne: room._id },
    approvalStatus: 'approved',
    status: 'available',
    ward: room.ward,
    price: { $gte: Math.max(0, (room.price || 0) - 500000), $lte: (room.price || 0) + 500000 }
  }).limit(3).lean();

  // Lưu lịch sử phòng đã xem vào session
  req.session.recentlyViewed = req.session.recentlyViewed || [];
  const rid = room._id.toString();
  req.session.recentlyViewed = [rid, ...req.session.recentlyViewed.filter(id => id !== rid)].slice(0, 5);
  const recentRooms = await Room.find({ _id: { $in: req.session.recentlyViewed, $ne: room._id } }).limit(4).lean();

  res.render('public/chitietphong', {
    title: `${room.title} — QNRent`,
    room,
    reviews,
    isFavorite,
    similarRooms,
    recentRooms
  });
};

exports.compareRooms = async (req, res) => {
  const ids = (req.query.ids || '')
    .split(',')
    .map(s => s.trim())
    .filter(id => mongoose.isValidObjectId(id))
    .slice(0, 3);
  const rooms = ids.length > 0
    ? await Room.find({ _id: { $in: ids } }).populate('property landlord', 'name electricityPrice waterPrice fullName').lean()
    : [];
  res.render('public/sosanh', {
    title: 'So sánh phòng trọ — QNRent',
    rooms
  });
};

exports.studentPosts = async (req, res) => {
  const { q, university, minBudget, maxBudget, ward, sort, page } = req.query;
  const filter = { status: 'open' };

  if (q && q.trim()) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { ward: rx }];
  }
  if (ward && ward !== 'all') {
    filter.ward = ward;
  }
  if (minBudget || maxBudget) {
    filter.budget = {};
    if (minBudget && Number(minBudget) > 0) filter.budget.$gte = Number(minBudget);
    if (maxBudget && Number(maxBudget) > 0) filter.budget.$lte = Number(maxBudget);
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'price_asc') sortOption = { budget: 1, createdAt: -1 };

  const currentPage = Math.max(1, Number(page) || 1);
  const limit = 12;

  let allPosts = await StudentPost.find(filter)
    .populate('author', 'fullName university role')
    .sort(sortOption)
    .lean();

  if (university && university.trim()) {
    const uRx = new RegExp(university.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    allPosts = allPosts.filter(p => uRx.test(p.author?.university || '') || uRx.test(p.description || ''));
  }

  const totalCount = allPosts.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const posts = allPosts.slice((currentPage - 1) * limit, currentPage * limit);

  res.render('public/sinhvientimtro', {
    title: 'Sinh viên đăng bài tìm trọ — QNRent',
    posts,
    query: req.query,
    totalCount,
    currentPage,
    totalPages
  });
};

exports.guide = (req, res) => {
  res.render('public/huongdanthue', { title: 'Hướng dẫn thuê phòng — QNRent' });
};

exports.askRoomQuestion = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.redirect('/search');
  }
  const { question } = req.body;
  if (question && question.trim()) {
    await Room.findByIdAndUpdate(req.params.id, {
      $push: {
        questions: {
          authorName: req.user.fullName,
          content: question.trim(),
          createdAt: new Date()
        }
      }
    });
    req.session.flash = { type: 'success', message: 'Đã gửi câu hỏi công khai.' };
  }
  res.redirect(`/rooms/${req.params.id}`);
};

exports.showProfile = (req, res) => {
  res.render('public/hosocanhan', { title: 'Hồ sơ cá nhân — QNRent' });
};

exports.updateProfile = async (req, res) => {
  const { fullName, username, phone, dateOfBirth, gender, address, avatar, university, newPassword } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) return res.redirect('/login');

  if (!fullName || !fullName.trim()) {
    req.session.flash = { type: 'error', message: 'Họ và tên không được để trống.' };
    return res.redirect('/profile');
  }

  user.fullName = fullName.trim();
  user.username = (username || '').trim();
  user.phone = (phone || '').trim();
  user.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : undefined;
  user.gender = gender || '';
  user.address = (address || '').trim();
  if (req.file) {
    user.avatar = '/uploads/' + req.file.filename;
  } else if (avatar !== undefined) {
    user.avatar = (avatar || '').trim();
  }
  if (user.role === 'nguoithue') user.university = (university || '').trim();

  if (newPassword && newPassword.trim().length > 0) {
    if (newPassword.trim().length < 6) {
      req.session.flash = { type: 'error', message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
      return res.redirect('/profile');
    }
    user.password = newPassword.trim();
  }
  await user.save();

  req.session.flash = { type: 'success', message: 'Đã cập nhật hồ sơ cá nhân thành công.' };
  res.redirect('/profile');
};
