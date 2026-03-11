const router = require('express').Router();
const Schedule = require('../models/Schedule');
const Attendance = require('../models/Attendance');
const auth = require('../middleware/auth');
const { requireRole } = auth;

const PRESENT_CODES = new Set(['Д', 'Н', 'Р']);

// GET /api/schedule?year=2025&month=2
router.get('/', auth, async (req, res) => {
  try {
    const year  = parseInt(req.query.year);
    const month = parseInt(req.query.month);
    const records = await Schedule.find({ year, month });
    // Return as { userId: { day: code } }
    const result = {};
    records.forEach(r => {
      result[r.userId] = Object.fromEntries(r.days || new Map());
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/schedule/:userId/:year/:month/:day
router.put('/:userId/:year/:month/:day', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const { userId, year, month, day } = req.params;
    const { code } = req.body; // null = delete
    const key = `days.${day}`;
    const update = code ? { $set: { [key]: code } } : { $unset: { [key]: '' } };
    await Schedule.findOneAndUpdate(
      { userId, year: +year, month: +month },
      update,
      { upsert: true, new: true }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/schedule/apply-today — apply schedule codes as attendance for today
router.post('/apply-today', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth(), day = now.getDate();
    const todayStr = now.toISOString().slice(0, 10);
    const records = await Schedule.find({ year, month });
    const ops = records.map(r => {
      const code = r.days?.get?.(String(day));
      const present = PRESENT_CODES.has(code);
      return {
        updateOne: {
          filter: { date: todayStr, userId: r.userId },
          update: { date: todayStr, userId: r.userId, present },
          upsert: true,
        }
      };
    });
    if (ops.length) await Attendance.bulkWrite(ops);
    req.app.get('io').emit('attendance:bulk', { date: todayStr });
    res.json({ ok: true, applied: ops.length });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
