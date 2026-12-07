const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, default: 'global' },
  siteName: { type: String, default: 'QNRent — Nhà trọ Sinh viên Quy Nhơn' },
  requireManualApproval: { type: Boolean, default: true },
  requireUtilityPrices: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Setting', settingSchema);
