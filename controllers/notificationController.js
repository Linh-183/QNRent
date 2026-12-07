const Notification = require('../models/Notification');

exports.list = async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });

  res.render('public/thongbao', {
    title: 'Thông báo — QNRent',
    notifications
  });
};
