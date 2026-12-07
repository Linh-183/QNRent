const path = require('path');
const express = require('express');
const session = require('express-session');
const connectDB = require('./config/db');
const { attachUser } = require('./middleware/auth');

const publicRoutes = require('./routes/publicRoutes');
const authRoutes = require('./routes/authRoutes');
const tenantRoutes = require('./routes/tenantRoutes');
const landlordRoutes = require('./routes/landlordRoutes');
const adminRoutes = require('./routes/adminRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(session({
  secret: process.env.SESSION_SECRET || 'qnrent-quynhon-2026-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24,
    httpOnly: true,
    sameSite: 'lax'
  }
}));

app.use(attachUser);

app.use('/', publicRoutes);
app.use('/', authRoutes);
app.use('/tenant', tenantRoutes);
app.use('/landlord', landlordRoutes);
app.use('/admin', adminRoutes);
app.use('/messages', messageRoutes);
app.use('/notifications', notificationRoutes);

app.use((req, res) => {
  res.status(404).render('public/404', { title: 'Không tìm thấy trang — QNRent' });
});

app.use((err, req, res, next) => {
  console.error('Server error:', err.stack || err.message);
  res.status(500).send('<h1>Lỗi hệ thống (500)</h1><p>Đã xảy ra lỗi. Vui lòng thử lại sau.</p><a href="/">Về trang chủ</a>');
});

async function runInvoiceReminders() {
  try {
    const Invoice = require('./models/Invoice');
    const Notification = require('./models/Notification');
    const now = new Date();
    const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const unpaid = await Invoice.find({
      status: { $ne: 'paid' },
      dueDate: { $lte: in3Days }
    }).lean();
    for (const inv of unpaid) {
      const tag = inv.dueDate < now ? 'Quá hạn thanh toán' : 'Sắp đến hạn thanh toán';
      const exists = await Notification.exists({
        user: inv.tenant,
        title: tag,
        link: '/tenant/invoices'
      });
      if (!exists) {
        await Notification.create({
          user: inv.tenant,
          title: tag,
          content: `Hóa đơn tháng ${inv.month || ''} (${new Intl.NumberFormat('vi-VN').format(inv.totalAmount || 0)} đ) cần được thanh toán.`,
          link: '/tenant/invoices'
        });
      }
    }
  } catch (e) {
    console.error('Invoice reminder error:', e.message);
  }
}

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`QNRent server running at http://localhost:${PORT}`);
    setTimeout(runInvoiceReminders, 10000);
    setInterval(runInvoiceReminders, 6 * 60 * 60 * 1000);
  });
}

start();
