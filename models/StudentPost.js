const mongoose = require('mongoose');

const studentPostSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  ward: { type: String, required: true, trim: true },
  budget: { type: Number, required: true },
  roomType: { type: String, enum: ['Phòng trọ', 'Chung cư mini', 'Ký túc xá', 'Ở ghép'], default: 'Phòng trọ' },
  description: { type: String, required: true, trim: true },
  contactPhone: { type: String, required: true, trim: true },
  status: { type: String, enum: ['open', 'closed'], default: 'open' }
}, { timestamps: true });

module.exports = mongoose.model('StudentPost', studentPostSchema);
