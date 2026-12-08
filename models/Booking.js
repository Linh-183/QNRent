const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  type: { type: String, enum: ['viewing', 'rental'], required: true },
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  visitDate: { type: Date },
  message: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);
