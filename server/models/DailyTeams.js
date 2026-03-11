const mongoose = require('mongoose');

const teamEntrySchema = new mongoose.Schema({
  id:             { type: String, required: true }, // uid
  members:        [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  vehicleId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },
  confirmedAlone: { type: Boolean, default: false },
}, { _id: false });

const dailyTeamsSchema = new mongoose.Schema({
  date: { type: String, required: true, unique: true }, // 'YYYY-MM-DD'
  list: [teamEntrySchema],
}, { timestamps: true });

module.exports = mongoose.model('DailyTeams', dailyTeamsSchema);
