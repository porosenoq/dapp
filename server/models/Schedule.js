const mongoose = require('mongoose');

// Stores one document per user per year-month
const scheduleSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  year:   { type: Number, required: true },
  month:  { type: Number, required: true }, // 0-indexed
  days:   { type: Map, of: String },        // { "1": "Д", "2": "Н", ... }
}, { timestamps: true });

scheduleSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

module.exports = mongoose.model('Schedule', scheduleSchema);
