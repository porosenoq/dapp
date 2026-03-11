const router = require('express').Router();
const Barrier = require('../models/Barrier');
const auth = require('../middleware/auth');
const { requireRole } = auth;

router.get('/', auth, async (req, res) => {
  try {
    const barriers = await Barrier.find().sort({ type: 1 });
    res.json(barriers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/barriers/:type/deploy  — deploy or return barriers
router.post('/:type/action', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const { action, amount, taskId, taskTitle, note } = req.body;
    const barrier = await Barrier.findOne({ type: req.params.type });
    if (!barrier) return res.status(404).json({ message: 'Barrier type not found' });

    if (action === 'deploy') {
      if (barrier.deployed + amount > barrier.total)
        return res.status(400).json({ message: 'Недостатъчно прегради' });
      barrier.deployed += amount;
    } else {
      barrier.deployed = Math.max(0, barrier.deployed - amount);
    }

    barrier.log.unshift({ action, amount, taskId, taskTitle, note, by: req.user.id });
    await barrier.save();
    res.json(barrier);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/barriers/:type — update totals
router.put('/:type', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const barrier = await Barrier.findOneAndUpdate(
      { type: req.params.type }, req.body, { new: true }
    );
    res.json(barrier);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
