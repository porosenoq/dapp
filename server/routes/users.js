const router = require('express').Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const { requireRole } = auth;

// GET /api/users — dispatcher/admin sees all except admin accounts
router.get('/', auth, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { role: { $ne: 'admin' } };
    const users = await User.find(filter).sort({ role: 1, lname: 1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users — admin only
router.post('/', auth, requireRole('admin'), async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/users/:id
router.put('/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const data = { ...req.body };
    if (!data.password) delete data.password; // don't clear password if not provided
    const user = await User.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!user) return res.status(404).json({ message: 'Not found' });
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/users/:id
router.delete('/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
