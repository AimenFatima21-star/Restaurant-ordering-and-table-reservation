const express = require('express');
const router = express.Router();
const pool = require('../db');
const { protect } = require('../middleware/auth');

// @route   POST /api/orders
// @desc    Place a new order (dine_in or takeaway)
// @access  Private (Logged-in user)
router.post('/', protect, async (req, res) => {
  const { table_id, order_type, pickup_time, notes, items } = req.body;

  // Basic validations
  if (!order_type || !['dine_in', 'takeaway'].includes(order_type)) {
    return res.status(400).json({ error: 'Valid order_type (dine_in or takeaway) is required' });
  }

  if (order_type === 'dine_in' && !table_id) {
    return res.status(400).json({ error: 'table_id is required for dine_in orders' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one item' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Validate table if dine_in
    if (order_type === 'dine_in') {
      const [tables] = await connection.query(
        'SELECT id FROM restaurant_tables WHERE id = ?',
        [table_id]
      );
      if (tables.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: 'Selected table does not exist' });
      }
    }

    // Fetch current prices & availability from DB for security
    const menuItemIds = items.map((item) => item.menu_item_id);
    const [dbItems] = await connection.query(
      'SELECT id, name, price, is_available FROM menu_items WHERE id IN (?)',
      [menuItemIds]
    );

    const dbItemMap = new Map(dbItems.map((item) => [item.id, item]));
    let totalAmount = 0;
    const validatedItems = [];

    for (const item of items) {
      const dbItem = dbItemMap.get(Number(item.menu_item_id));
      if (!dbItem) {
        await connection.rollback();
        return res.status(404).json({ error: `Menu item ID ${item.menu_item_id} not found` });
      }
      if (!dbItem.is_available) {
        await connection.rollback();
        return res.status(400).json({ error: `${dbItem.name} is currently unavailable` });
      }

      const quantity = Number(item.quantity);
      if (!quantity || quantity < 1) {
        await connection.rollback();
        return res.status(400).json({ error: `Invalid quantity for ${dbItem.name}` });
      }

      const unitPrice = Number(dbItem.price);
      totalAmount += unitPrice * quantity;

      validatedItems.push({
        menu_item_id: dbItem.id,
        name: dbItem.name,
        quantity,
        unit_price: unitPrice,
        item_note: item.item_note || null,
      });
    }

    // Insert into orders table
    const [orderResult] = await connection.query(
      `INSERT INTO orders (user_id, table_id, order_type, pickup_time, status, notes)
       VALUES (?, ?, ?, ?, 'new', ?)`,
      [
        req.user.id,
        order_type === 'dine_in' ? table_id : null,
        order_type,
        order_type === 'takeaway' && pickup_time ? pickup_time : null,
        notes || null,
      ]
    );

    const orderId = orderResult.insertId;

    // Insert all order items
    for (const vItem of validatedItems) {
      await connection.query(
        `INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, item_note)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, vItem.menu_item_id, vItem.quantity, vItem.unit_price, vItem.item_note]
      );
    }

    await connection.commit();

    res.status(201).json({
      message: 'Order placed successfully',
      order: {
        id: orderId,
        user_id: req.user.id,
        table_id: order_type === 'dine_in' ? table_id : null,
        order_type,
        pickup_time: order_type === 'takeaway' ? pickup_time || null : null,
        status: 'new',
        notes: notes || null,
        total_amount: Number(totalAmount.toFixed(2)),
        items: validatedItems,
      },
    });
  } catch (err) {
    await connection.rollback();
    console.error('Error placing order:', err);
    res.status(500).json({ error: 'Failed to place order' });
  } finally {
    connection.release();
  }
});

// @route   GET /api/orders/my-orders
// @desc    Get logged-in customer's order history with items
// @access  Private
router.get(['/my', '/my-orders'], protect, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, rt.table_number
       FROM orders o
       LEFT JOIN restaurant_tables rt ON o.table_id = rt.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    if (orders.length === 0) {
      return res.json([]);
    }

    const orderIds = orders.map((o) => o.id);
    const [orderItems] = await pool.query(
      `SELECT oi.*, m.name AS item_name, m.image_url
       FROM order_items oi
       JOIN menu_items m ON oi.menu_item_id = m.id
       WHERE oi.order_id IN (?)`,
      [orderIds]
    );

    const ordersWithItems = orders.map((order) => {
      const items = orderItems.filter((item) => item.order_id === order.id);
      const total_amount = items.reduce(
        (sum, item) => sum + Number(item.unit_price) * item.quantity,
        0
      );
      return {
        ...order,
        total_amount: Number(total_amount.toFixed(2)),
        items,
      };
    });

    res.json(ordersWithItems);
  } catch (err) {
    console.error('Error fetching user orders:', err);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// @route   GET /api/orders/:id
// @desc    Get single order details by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, rt.table_number, u.name AS customer_name
       FROM orders o
       LEFT JOIN restaurant_tables rt ON o.table_id = rt.id
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [req.params.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orders[0];

    // Customers can only view their own orders; staff/admin can view any
    if (req.user.role === 'customer' && order.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const [items] = await pool.query(
      `SELECT oi.*, m.name AS item_name, m.image_url
       FROM order_items oi
       JOIN menu_items m ON oi.menu_item_id = m.id
       WHERE oi.order_id = ?`,
      [order.id]
    );

    const total_amount = items.reduce(
      (sum, item) => sum + Number(item.unit_price) * item.quantity,
      0
    );

    res.json({
      ...order,
      total_amount: Number(total_amount.toFixed(2)),
      items,
    });
  } catch (err) {
    console.error('Error fetching order details:', err);
    res.status(500).json({ error: 'Failed to fetch order details' });
  }
});

module.exports = router;