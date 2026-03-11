const router = require('express').Router();
const DailyTeams = require('../models/DailyTeams');
const auth = require('../middleware/auth');
const { requireRole } = auth;

const todayStr = () => new Date().toISOString().slice(0, 10);

// GET /api/teams?date=YYYY-MM-DD
router.get('/', auth, async (req, res) => {
  try {
    const date = req.query.date || todayStr();
    const doc = await DailyTeams.findOne({ date })
      .populate('list.members', 'fname lname role')
      .populate('list.vehicleId', 'name plate');
    res.json(doc || { date, list: [] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/teams — replace entire day's teams (upsert)
router.put('/', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const { date = todayStr(), list } = req.body;
    const doc = await DailyTeams.findOneAndUpdate(
      { date },
      { date, list },
      { upsert: true, new: true, runValidators: true }
    ).populate('list.members', 'fname lname role')
     .populate('list.vehicleId', 'name plate');
    req.app.get('io').emit('teams:updated', doc);
    res.json(doc);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
