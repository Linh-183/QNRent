const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Contract = require('../models/Contract');

const sseClients = new Map();

function pushSse(userId, payload) {
  const clients = sseClients.get(String(userId));
  if (!clients) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const clientRes of clients) {
    clientRes.write(data);
  }
}

exports.inbox = async (req, res) => {
  const myId = req.user._id;
  const targetId = req.query.to || null;

  // Chỉ lấy những người đã từng nhắn tin, đặt lịch/yêu cầu thuê, hoặc có hợp đồng với mình
  const [sentTo, receivedFrom, bookings, contracts] = await Promise.all([
    Message.distinct('receiver', { sender: myId }),
    Message.distinct('sender', { receiver: myId }),
    Booking.find({ $or: [{ tenant: myId }, { landlord: myId }] }).select('tenant landlord').lean(),
    Contract.find({ $or: [{ tenant: myId }, { landlord: myId }] }).select('tenant landlord').lean()
  ]);

  const contactIdSet = new Set([
    ...sentTo.map(String),
    ...receivedFrom.map(String),
    ...bookings.flatMap(b => [String(b.tenant), String(b.landlord)]),
    ...contracts.flatMap(c => [String(c.tenant), String(c.landlord)])
  ]);
  contactIdSet.delete(String(myId));
  if (targetId && mongoose.isValidObjectId(targetId)) {
    contactIdSet.add(String(targetId));
  }

  const contacts = await User.find({
    _id: { $in: Array.from(contactIdSet) },
    isActive: true
  })
    .select('fullName email phone role')
    .lean();

  let activeContact = null;
  let messages = [];

  if (targetId && mongoose.isValidObjectId(targetId)) {
    activeContact = await User.findById(targetId).select('fullName email phone role').lean();
  } else if (contacts.length > 0) {
    activeContact = contacts[0];
  }

  if (activeContact) {
    await Message.updateMany(
      { sender: activeContact._id, receiver: myId, isRead: false },
      { isRead: true }
    );
    messages = await Message.find({
      $or: [
        { sender: myId, receiver: activeContact._id },
        { sender: activeContact._id, receiver: myId }
      ]
    })
      .sort({ createdAt: 1 })
      .lean();
  }

  res.render('public/tinnhan', {
    title: 'Tin nhắn — QNRent',
    contacts,
    activeContact,
    messages
  });
};

exports.sendMessage = async (req, res) => {
  const { receiverId, content } = req.body;
  if (!receiverId || !mongoose.isValidObjectId(receiverId) || !content || !content.trim()) {
    req.session.flash = { type: 'error', message: 'Người nhận hoặc nội dung tin nhắn không hợp lệ.' };
    return res.redirect('/messages');
  }
  if (String(receiverId) === String(req.user._id)) {
    req.session.flash = { type: 'error', message: 'Không thể gửi tin nhắn cho chính mình.' };
    return res.redirect('/messages');
  }
  const receiverExists = await User.exists({ _id: receiverId, isActive: true });
  if (!receiverExists) {
    req.session.flash = { type: 'error', message: 'Người nhận không tồn tại.' };
    return res.redirect('/messages');
  }

  const msg = await Message.create({
    sender: req.user._id,
    receiver: receiverId,
    content: content.trim()
  });
  pushSse(receiverId, { message: msg });

  res.redirect(`/messages?to=${receiverId}`);
};

exports.apiMessages = async (req, res) => {
  const myId = req.user._id;
  const targetId = req.query.to;
  if (!targetId || !mongoose.isValidObjectId(targetId)) {
    return res.json({ messages: [] });
  }
  const messages = await Message.find({
    $or: [
      { sender: myId, receiver: targetId },
      { sender: targetId, receiver: myId }
    ]
  }).sort({ createdAt: 1 }).lean();
  res.json({ messages });
};

exports.stream = (req, res) => {
  const userId = String(req.user._id);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (!sseClients.has(userId)) sseClients.set(userId, new Set());
  sseClients.get(userId).add(res);

  const keepAlive = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => {
    clearInterval(keepAlive);
    const set = sseClients.get(userId);
    if (set) {
      set.delete(res);
      if (set.size === 0) sseClients.delete(userId);
    }
  });
};

exports.apiSendMessage = async (req, res) => {
  const { receiverId, content } = req.body;
  if (!receiverId || !mongoose.isValidObjectId(receiverId) || !content || !content.trim()) {
    return res.status(400).json({ error: 'Nội dung tin nhắn không hợp lệ.' });
  }
  const msg = await Message.create({
    sender: req.user._id,
    receiver: receiverId,
    content: content.trim()
  });
  pushSse(receiverId, { message: msg });
  res.json({ message: msg });
};
