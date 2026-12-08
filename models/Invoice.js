const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
  contract: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true },
  oldElec: { type: Number, default: 0 },
  newElec: { type: Number, default: 0 },
  elecCost: { type: Number, default: 0 },
  oldWater: { type: Number, default: 0 },
  newWater: { type: Number, default: 0 },
  waterCost: { type: Number, default: 0 },
  serviceCost: { type: Number, default: 0 },
  roomRent: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  receiptImage: { type: String, default: '' },
  paidAt: { type: Date },
  dueDate: { type: Date, default: () => new Date(Date.now() + 5 * 24 * 60 * 60 * 1000) }
}, { timestamps: true });

module.exports = mongoose.model('Invoice', invoiceSchema);
