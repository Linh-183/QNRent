const mongoose = require('mongoose');

const tenantRecordSchema = new mongoose.Schema({
  landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', default: null },
  fullName: { type: String, required: true, trim: true },
  dateOfBirth: { type: Date },
  cccd: { type: String, required: true, trim: true },
  cccdIssueDate: { type: Date },
  permanentAddress: { type: String, default: '', trim: true },
  phone: { type: String, required: true, trim: true },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date },
  residenceStatus: { type: String, enum: ['staying', 'moved_out'], default: 'staying' }
}, { timestamps: true });

module.exports = mongoose.model('TenantRecord', tenantRecordSchema);
