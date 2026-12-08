const User = require('../models/User');
const Notification = require('../models/Notification');
const Message = require('../models/Message');

function formatVND(amount) {
  return Math.round(Number(amount) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' VNĐ';
}

async function attachUser(req, res, next) {
  res.locals.formatVND = formatVND;
  res.locals.currentPath = req.path;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;

  res.locals.unreadNotifications = 0;
  res.locals.unreadMessages = 0;

  if (req.session.userId) {
    try {
      const user = await User.findById(req.session.userId).lean();
      if (user && user.isActive) {
        req.user = user;
        res.locals.currentUser = user;
        res.locals.unreadNotifications = await Notification.countDocuments({ user: user._id, isRead: false });
        res.locals.unreadMessages = await Message.countDocuments({ receiver: user._id, isRead: false });
      } else {
        req.session.destroy(() => {});
        res.locals.currentUser = null;
      }
    } catch {
      res.locals.currentUser = null;
    }
  } else {
    res.locals.currentUser = null;
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    req.session.flash = { type: 'error', message: 'Vui lòng đăng nhập để tiếp tục.' };
    return res.redirect('/login');
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      req.session.flash = { type: 'error', message: 'Vui lòng đăng nhập để tiếp tục.' };
      return res.redirect('/login');
    }
    if (!roles.includes(req.user.role)) {
      req.session.flash = { type: 'error', message: 'Bạn không có quyền truy cập khu vực này.' };
      return res.redirect('/');
    }
    next();
  };
}

module.exports = { attachUser, requireAuth, requireRole, formatVND };
