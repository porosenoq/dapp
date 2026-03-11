const mongoose = require('mongoose');

const barrierSchema = new mongoose.Schema({
  type:     { type: String, enum: ['white', 'yellow', 'grey'], required: true },
  total:    { type: Number, default: 40 },
  deployed: { type: Number, default: 0 },
  log: [{
    action:    { type: String, enum: ['deploy', 'return'] },
    amount:    Number,
    taskId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    taskTitle: String,
    note:      String,
    date:      { type: Date, default: Date.now },
    by:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Barrier', barrierSchema);
