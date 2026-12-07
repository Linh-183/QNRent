const crypto = require('crypto');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

exports.showLogin = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('public/dangnhap', { title: 'Đăng nhập — QNRent' });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').trim().toLowerCase() });
  if (!user || !(await user.comparePassword(password || ''))) {
    req.session.flash = { type: 'error', message: 'Email hoặc mật khẩu không chính xác.' };
    return res.redirect('/login');
  }
  if (!user.isActive) {
    req.session.flash = { type: 'error', message: 'Tài khoản đã bị khóa.' };
    return res.redirect('/login');
  }

  req.session.userId = user._id;
  await ActivityLog.create({
    actor: user._id,
    actorName: user.fullName,
    role: user.role,
    action: 'Đăng nhập hệ thống',
    target: user.email
  });

  req.session.flash = { type: 'success', message: `Chào mừng ${user.fullName} quay trở lại.` };
  return res.redirect('/');
};

exports.showRegister = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('public/dangky', { title: 'Đăng ký tài khoản — QNRent' });
};

exports.register = async (req, res) => {
  const { fullName, email, password, phone, role, university } = req.body;
  const safeRole = (role === 'chutro' || role === 'landlord') ? 'chutro' : 'nguoithue';
  const existing = await User.findOne({ email: (email || '').trim().toLowerCase() });
  if (existing) {
    req.session.flash = { type: 'error', message: 'Email này đã được sử dụng.' };
    return res.redirect('/register');
  }

  const user = await User.create({
    fullName,
    email,
    password,
    phone,
    role: safeRole,
    university: safeRole === 'nguoithue' ? university : ''
  });

  req.session.userId = user._id;
  req.session.flash = { type: 'success', message: 'Đăng ký tài khoản thành công.' };
  return res.redirect('/');
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
};

exports.showForgotPassword = (req, res) => {
  res.render('public/quenmatkhau', { title: 'Quên mật khẩu — QNRent' });
};

exports.resetPassword = async (req, res) => {
  const { email, newPassword, token } = req.body;
  const normalizedEmail = (email || '').trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!token) {
    if (user) {
      const resetToken = crypto.randomBytes(24).toString('hex');
      req.session.passwordReset = {
        email: normalizedEmail,
        token: resetToken,
        expiresAt: Date.now() + 15 * 60 * 1000
      };
      console.log(`[QNRent] Password reset token for ${normalizedEmail}: ${resetToken}`);
    }
    req.session.flash = {
      type: 'success',
      message: 'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi. Vui lòng nhập mã xác thực.'
    };
    return res.redirect('/forgot-password');
  }

  const pending = req.session.passwordReset;
  if (
    !pending ||
    pending.email !== normalizedEmail ||
    pending.token !== token.trim() ||
    Date.now() > pending.expiresAt
  ) {
    req.session.flash = { type: 'error', message: 'Mã xác thực không hợp lệ hoặc đã hết hạn.' };
    return res.redirect('/forgot-password');
  }

  if (!user) {
    req.session.flash = { type: 'error', message: 'Không tìm thấy tài khoản với email này.' };
    return res.redirect('/forgot-password');
  }
  if (!newPassword || newPassword.trim().length < 6) {
    req.session.flash = { type: 'error', message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
    return res.redirect('/forgot-password');
  }
  user.password = newPassword.trim();
  await user.save();
  delete req.session.passwordReset;
  req.session.flash = { type: 'success', message: 'Đã đặt lại mật khẩu thành công. Vui lòng đăng nhập.' };
  res.redirect('/login');
};
