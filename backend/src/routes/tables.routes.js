const express = require('express');
const router = express.Router();
const pool = require('../db');
const { protect } = require('../middleware/auth');

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

const buildQrCodeUrl = (tableNumber) => {
  const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  return `${baseUrl}/menu?table=${encodeURIComponent(tableNumber)}`;
};

// GET /api/tables - List all tables
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, table_number, capacity, qr_code_url, status FROM restaurant_tables ORDER BY table_number ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/tables/:id - Get single table
router.get('/:id', async (req, res, next) => {
  try {
    const tableId = Number(req.params.id);
    if (!Number.isInteger(tableId) || tableId <= 0) {
      return res.status(400).json({ error: 'Invalid table id' });
    }

    const [rows] = await pool.query(
      'SELECT id, table_number, capacity, qr_code_url, status FROM restaurant_tables WHERE id = ?',
      [tableId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Table not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// POST /api/tables - Create table & generate QR code URL (Admin only)
router.post('/', protect, requireAdmin, async (req, res, next) => {
  try {
    const tableNumber = Number(req.body.table_number ?? req.body.tableNumber);
    const capacity = Number(req.body.capacity);
    const status =
      req.body.status !== undefined ? String(req.body.status).trim() : 'available';

    if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
      return res.status(400).json({ error: 'Valid positive table_number is required' });
    }
    if (!Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({ error: 'Valid positive capacity is required' });
    }
    if (!status) {
      return res.status(400).json({ error: 'Status cannot be empty' });
    }

    const qrCodeUrl = buildQrCodeUrl(tableNumber);

    const [result] = await pool.query(
      `
      INSERT INTO restaurant_tables (table_number, capacity, qr_code_url, status)
      VALUES (?, ?, ?, ?)
      `,
      [tableNumber, capacity, qrCodeUrl, status]
    );

    const [created] = await pool.query(
      'SELECT id, table_number, capacity, qr_code_url, status FROM restaurant_tables WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(created[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Table number already exists' });
    }
    next(err);
  }
});

// PUT /api/tables/:id - Update table & refresh QR code URL (Admin only)
router.put('/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const tableId = Number(req.params.id);
    if (!Number.isInteger(tableId) || tableId <= 0) {
      return res.status(400).json({ error: 'Invalid table id' });
    }

    const [existingRows] = await pool.query(
      'SELECT * FROM restaurant_tables WHERE id = ?',
      [tableId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Table not found' });
    }

    const current = existingRows[0];

    const rawTableNum = req.body.table_number ?? req.body.tableNumber;
    const tableNumber =
      rawTableNum !== undefined ? Number(rawTableNum) : Number(current.table_number);
    if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
      return res.status(400).json({ error: 'Valid positive table_number is required' });
    }

    const capacity =
      req.body.capacity !== undefined ? Number(req.body.capacity) : Number(current.capacity);
    if (!Number.isInteger(capacity) || capacity <= 0) {
      return res.status(400).json({ error: 'Valid positive capacity is required' });
    }

    const status =
      req.body.status !== undefined ? String(req.body.status).trim() : current.status;
    if (!status) {
      return res.status(400).json({ error: 'Status cannot be empty' });
    }

    const qrCodeUrl = buildQrCodeUrl(tableNumber);

    await pool.query(
      `
      UPDATE restaurant_tables
      SET table_number = ?, capacity = ?, qr_code_url = ?, status = ?
      WHERE id = ?
      `,
      [tableNumber, capacity, qrCodeUrl, status, tableId]
    );

    const [updated] = await pool.query(
      'SELECT id, table_number, capacity, qr_code_url, status FROM restaurant_tables WHERE id = ?',
      [tableId]
    );

    res.json(updated[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Table number already exists' });
    }
    next(err);
  }
});

// DELETE /api/tables/:id - Delete table (Admin only)
router.delete('/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const tableId = Number(req.params.id);
    if (!Number.isInteger(tableId) || tableId <= 0) {
      return res.status(400).json({ error: 'Invalid table id' });
    }

    const [existingRows] = await pool.query(
      'SELECT id FROM restaurant_tables WHERE id = ?',
      [tableId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Table not found' });
    }

    await pool.query('DELETE FROM restaurant_tables WHERE id = ?', [tableId]);
    res.json({ message: 'Table deleted successfully', id: tableId });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res
        .status(409)
        .json({ error: 'Cannot delete table referenced by existing reservations or orders' });
    }
    next(err);
  }
});

module.exports = router;