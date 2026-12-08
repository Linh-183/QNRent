const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  monthlyRent: { type: Number, required: true },
  deposit: { type: Number, required: true },
  assets: { type: String, default: 'Giường, tủ, bàn học, chìa khóa phòng' },
  rules: { type: String, default: 'Giữ gìn vệ sinh chung, đóng tiền đúng hạn' },
  status: { type: String, enum: ['active', 'ended', 'terminated'], default: 'active' },
  tenantSignedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Contract', contractSchema);
