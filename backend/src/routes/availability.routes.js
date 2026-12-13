const router = require('express').Router();
const pool = require('../db');
const { protect } = require('../middleware/auth');

// GET /api/tables/available?date=2026-12-20&time=19:00&size=2
router.get('/available', protect, async (req, res) => {
  const { date, time, size } = req.query;
  if (!date || !time || !(size >= 1)) {
    return res.status(400).json({ error: 'date, time and size are required' });
  }
  try {
    // tables big enough, without an overlapping 90 minute booking
    const [tables] = await pool.query(
      `SELECT id, table_number, capacity FROM restaurant_tables
       WHERE capacity >= ? AND id NOT IN (
         SELECT table_id FROM reservations
         WHERE reservation_date = ? AND status = 'booked'
         AND ? < end_time AND ADDTIME(?, '01:30:00') > start_time
       )
       ORDER BY table_number`,
      [Number(size), date, time, time]);
    res.json(tables);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load tables' });
  }
});

module.exports = router;