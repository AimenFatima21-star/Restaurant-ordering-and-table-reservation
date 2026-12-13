const router = require('express').Router();
const pool = require('../db');
const { protect } = require('../middleware/auth');

// Create (POST) and update (PUT) use the same checks
async function saveReservation(req, res) {
  const id = req.params.id || 0;
  const { table_id, reservation_date, start_time, party_size } = req.body;
  const start = new Date(`${reservation_date}T${start_time}`);

  if (!table_id || !(party_size >= 1) || !(start > new Date())) {
    return res.status(400).json({ error: 'Valid table, party size and future date/time required' });
  }
  if (start_time > '22:00') {
    return res.status(400).json({ error: 'Last booking is at 22:00' });
  }

  // each booking lasts 90 minutes
  const end = new Date(start.getTime() + 90 * 60000);
  const endTime = end.toTimeString().slice(0, 8);

  let db;
  try {
    db = await pool.getConnection();
    await db.beginTransaction();

    // FOR UPDATE locks the table row, so two people can't book it together
    const [[table]] = await db.query(
      'SELECT capacity FROM restaurant_tables WHERE id = ? FOR UPDATE', [table_id]);
    if (!table || party_size > table.capacity) {
      await db.rollback();
      return res.status(400).json({ error: 'Table not found or too small' });
    }

    // overlap: new_start < old_end AND new_end > old_start
    const [clash] = await db.query(
      `SELECT id FROM reservations
       WHERE table_id = ? AND reservation_date = ? AND status = 'booked'
       AND ? < end_time AND ? > start_time AND id != ?`,
      [table_id, reservation_date, start_time, endTime, id]);
    if (clash.length) {
      await db.rollback();
      return res.status(409).json({ error: 'Table already booked for this time' });
    }

    const values = [table_id, reservation_date, start_time, endTime, party_size];
    if (id) {
      const [result] = await db.query(
        `UPDATE reservations SET table_id=?, reservation_date=?, start_time=?, end_time=?, party_size=?
         WHERE id=? AND user_id=? AND status='booked'`,
        [...values, id, req.user.id]);
      if (!result.affectedRows) {
        await db.rollback();
        return res.status(404).json({ error: 'Reservation not found' });
      }
    } else {
      await db.query(
        `INSERT INTO reservations (table_id, reservation_date, start_time, end_time, party_size, user_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [...values, req.user.id]);
    }

    await db.commit();
    res.status(id ? 200 : 201).json({ message: 'Reservation saved' });
  } catch (err) {
    if (db) await db.rollback();
    console.error(err);
    res.status(500).json({ error: 'Could not save reservation' });
  } finally {
    if (db) db.release();
  }
}

const customerOnly = (req, res, next) =>
  req.user.role === 'customer' ? next() : res.status(403).json({ error: 'Customers only' });

router.post('/', protect, customerOnly, saveReservation);
router.put('/:id', protect, customerOnly, saveReservation);

// Read: customer sees own, admin sees all
router.get('/', protect, async (req, res) => {
  if (!['customer', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  try {
    const [rows] = await pool.query(
      `SELECT r.*, DATE_FORMAT(r.reservation_date, '%Y-%m-%d') AS reservation_date, t.table_number
       FROM reservations r JOIN restaurant_tables t ON t.id = r.table_id
       WHERE ? = 'admin' OR r.user_id = ?
       ORDER BY r.reservation_date, r.start_time`,
      [req.user.role, req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Could not load reservations' });
  }
});

// Delete = cancel (we keep the record)
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const [result] = await pool.query(
      `UPDATE reservations SET status = 'cancelled'
       WHERE id = ? AND status = 'booked' AND (user_id = ? OR ? = 'admin')`,
      [req.params.id, req.user.id, req.user.role]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Reservation not found' });
    res.json({ message: 'Reservation cancelled' });
  } catch (err) {
    res.status(500).json({ error: 'Could not cancel' });
  }
});

module.exports = router;