const router = require('express').Router();
const Attendance = require('../models/Attendance');
const auth = require('../middleware/auth');
const { requireRole } = auth;

const todayStr = () => new Date().toISOString().slice(0, 10);

// GET /api/attendance?date=YYYY-MM-DD
router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    const records = await Attendance.find({ date }).populate('userId', 'fname lname role');
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/attendance — upsert one record
router.put('/', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const { userId, present, date = todayStr() } = req.body;
    const record = await Attendance.findOneAndUpdate(
      { date, userId },
      { date, userId, present },
      { upsert: true, new: true }
    );
    req.app.get('io').emit('attendance:updated', record);
    res.json(record);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/attendance/bulk — set multiple at once
router.put('/bulk', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const { date = todayStr(), records } = req.body; // [{userId, present}]
    const ops = records.map(r => ({
      updateOne: {
        filter: { date, userId: r.userId },
        update: { date, userId: r.userId, present: r.present },
        upsert: true,
      }
    }));
    await Attendance.bulkWrite(ops);
    req.app.get('io').emit('attendance:bulk', { date });
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
