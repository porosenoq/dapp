const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  date:   { type: String, required: true }, // 'YYYY-MM-DD'
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  present: { type: Boolean, default: false },
}, { timestamps: true });

attendanceSchema.index({ date: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
