const router = require('express').Router();
const Task = require('../models/Task');
const auth = require('../middleware/auth');
const { requireRole } = auth;

// GET /api/tasks?status=active&date=YYYY-MM-DD
router.get('/', auth, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.date)   filter.date   = req.query.date;
    // Workers see only tasks they are members of
    if (req.user.role === 'worker') filter.members = req.user.id;
    const tasks = await Task.find(filter)
      .populate('members', 'fname lname role')
      .populate('vehicleId', 'name plate')
      .populate('dispatchedBy', 'fname lname')
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tasks — dispatch a team
router.post('/', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const task = new Task({ ...req.body, dispatchedBy: req.user.id });
    await task.save();
    await task.populate('members', 'fname lname');
    await task.populate('vehicleId', 'name plate');
    req.app.get('io').emit('task:created', task);
    res.status(201).json(task);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/tasks/:id/status
router.patch('/:id/status', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const update = { status };
    if (status === 'done') update.completedAt = new Date();
    const task = await Task.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('members', 'fname lname')
      .populate('vehicleId', 'name plate');
    if (!task) return res.status(404).json({ message: 'Not found' });
    req.app.get('io').emit('task:updated', task);
    res.json(task);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', auth, requireRole('dispatcher', 'admin'), async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    req.app.get('io').emit('task:deleted', { id: req.params.id });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
