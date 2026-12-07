const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  landlord: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  ward: { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  electricityPrice: { type: Number, default: 3500 },
  waterPrice: { type: Number, default: 15000 },
  internetPrice: { type: Number, default: 100000 },
  trashPrice: { type: Number, default: 20000 },
  description: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Property', propertySchema);
