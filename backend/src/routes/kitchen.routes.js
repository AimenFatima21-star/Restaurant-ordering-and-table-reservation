const router = require('express').Router();
const pool = require('../db');
const { protect } = require('../middleware/auth');

const allow = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Access denied' });

// GET /api/orders?status=new  (list for kitchen board)
router.get('/', protect, allow('kitchen', 'waiter', 'admin'), async (req, res) => {
  const { status } = req.query;
  try {
    const [orders] = await pool.query(
      `SELECT o.*, t.table_number FROM orders o
       LEFT JOIN restaurant_tables t ON t.id = o.table_id
       ${status ? 'WHERE o.status = ?' : ''}
       ORDER BY o.created_at`,
      status ? [status] : []);
    const [items] = await pool.query(
      `SELECT oi.*, m.name FROM order_items oi
       JOIN menu_items m ON m.id = oi.menu_item_id`);
    res.json(orders.map((o) => ({ ...o, items: items.filter((i) => i.order_id === o.id) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load orders' });
  }
});

// status can only move one step forward
const previous = { preparing: 'new', ready: 'preparing' };

router.patch('/:id/status', protect, allow('kitchen'), async (req, res) => {
  const { status } = req.body;
  if (!['preparing', 'ready'].includes(status)) {
    return res.status(400).json({ error: 'Status must be preparing or ready' });
  }
  try {
    const [result] = await pool.query(
      'UPDATE orders SET status = ? WHERE id = ? AND status = ?',
      [status, req.params.id, previous[status]]);
    if (!result.affectedRows) {
      return res.status(409).json({ error: 'Order not found or step not allowed' });
    }
    res.json({ message: 'Status updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update status' });
  }
});

module.exports = router;