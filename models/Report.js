const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetRoom: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  reason: { type: String, required: true, trim: true },
  status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
