const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  name:      { type: String, required: true },
  plate:     String,
  equipment: [String],
}, { timestamps: true });

module.exports = mongoose.model('Vehicle', vehicleSchema);
