const mongoose = require('mongoose');

const contentItemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  type: { type: String, enum: ['banner', 'article', 'policy'], default: 'article' },
  summary: { type: String, trim: true, default: '' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('ContentItem', contentItemSchema);
