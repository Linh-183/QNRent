const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  group: { type: String, enum: ['roomType', 'amenity', 'ward'], default: 'amenity' }
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
