const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  roomCode: { type: String, required: true, trim: true },
  ward: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  price: { type: Number, required: true },
  area: { type: Number, required: true },
  roomType: { type: String, enum: ['Phòng trọ', 'Chung cư mini', 'Ký túc xá', 'Nhà nguyên căn', 'Ở ghép'], default: 'Phòng trọ' },
  maxOccupants: { type: Number, default: 2 },
  status: { type: String, enum: ['available', 'rented', 'maintenance', 'hidden'], default: 'available' },
  approvalStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'approved' },
  amenities: [{ type: String }],
  images: [{ type: String }],
  description: { type: String, default: '' },
  featured: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
  priceHistory: [{
    oldPrice: { type: Number, required: true },
    newPrice: { type: Number, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reason: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now }
  }],
  questions: [{
    authorName: String,
    content: String,
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
