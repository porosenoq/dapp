const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  notes:       String,
  address:     String,
  lat:         Number,
  lng:         Number,
  status:      { type: String, enum: ['active', 'done', 'archived'], default: 'active' },
  teamId:      { type: String }, // logical team id (uid)
  members:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  vehicleId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  vehicleName: String,
  dispatchedBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  date:        { type: String }, // 'YYYY-MM-DD'
  completedAt: Date,
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);
