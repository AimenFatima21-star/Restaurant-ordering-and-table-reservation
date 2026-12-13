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

const toBoolean = (val, defaultVal = true) => {
  if (val === undefined) return defaultVal;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const normalized = val.trim().toLowerCase();
    if (['true', '1', 'yes'].includes(normalized)) return true;
    if (['false', '0', 'no'].includes(normalized)) return false;
  }
  return null;
};

// GET /api/menu - List menu items (supports ?categoryId= and ?available=true/false)
router.get('/', async (req, res, next) => {
  try {
    const conditions = [];
    const params = [];

    if (req.query.categoryId !== undefined && req.query.categoryId !== '') {
      const categoryId = Number(req.query.categoryId);
      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        return res.status(400).json({ error: 'Invalid categoryId filter' });
      }
      conditions.push('m.category_id = ?');
      params.push(categoryId);
    }

    if (req.query.available !== undefined && req.query.available !== '') {
      const availableBool = toBoolean(req.query.available, null);
      if (availableBool === null) {
        return res
          .status(400)
          .json({ error: 'Invalid available filter (use true or false)' });
      }
      conditions.push('m.is_available = ?');
      params.push(availableBool ? 1 : 0);
    }

    let sql = `
      SELECT
        m.id,
        m.category_id,
        c.name AS category_name,
        m.name,
        m.description,
        m.price,
        m.image_url,
        m.is_available,
        m.created_at
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
    `;

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY m.id ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/menu/:id - Get single menu item
router.get('/:id', async (req, res, next) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: 'Invalid menu item id' });
    }

    const [rows] = await pool.query(
      `
      SELECT
        m.id,
        m.category_id,
        c.name AS category_name,
        m.name,
        m.description,
        m.price,
        m.image_url,
        m.is_available,
        m.created_at
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
      WHERE m.id = ?
      `,
      [itemId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// POST /api/menu - Create menu item (Admin only)
router.post('/', protect, requireAdmin, async (req, res, next) => {
  try {
    const categoryId = Number(req.body.category_id ?? req.body.categoryId);
    const name = (req.body.name || '').trim();
    const description =
      req.body.description !== undefined ? String(req.body.description).trim() : null;
    const price = Number(req.body.price);
    const imageUrl =
      req.body.image_url !== undefined || req.body.imageUrl !== undefined
        ? String(req.body.image_url ?? req.body.imageUrl).trim() || null
        : null;
    const isAvailable = toBoolean(
      req.body.is_available ?? req.body.isAvailable,
      true
    );

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ error: 'Valid category_id is required' });
    }
    if (!name) {
      return res.status(400).json({ error: 'Menu item name is required' });
    }
    if (Number.isNaN(price) || price < 0) {
      return res.status(400).json({ error: 'Valid non-negative price is required' });
    }
    if (isAvailable === null) {
      return res.status(400).json({ error: 'Invalid is_available value' });
    }

    const [catRows] = await pool.query('SELECT id FROM categories WHERE id = ?', [
      categoryId,
    ]);
    if (catRows.length === 0) {
      return res.status(400).json({ error: 'Category does not exist' });
    }

    const [result] = await pool.query(
      `
      INSERT INTO menu_items
        (category_id, name, description, price, image_url, is_available)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [categoryId, name, description || null, price, imageUrl, isAvailable ? 1 : 0]
    );

    const [created] = await pool.query(
      `
      SELECT
        m.id,
        m.category_id,
        c.name AS category_name,
        m.name,
        m.description,
        m.price,
        m.image_url,
        m.is_available,
        m.created_at
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
      WHERE m.id = ?
      `,
      [result.insertId]
    );

    res.status(201).json(created[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/menu/:id - Update menu item (Admin only)
router.put('/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: 'Invalid menu item id' });
    }

    const [existingRows] = await pool.query(
      'SELECT * FROM menu_items WHERE id = ?',
      [itemId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    const current = existingRows[0];

    const rawCat = req.body.category_id ?? req.body.categoryId;
    const categoryId = rawCat !== undefined ? Number(rawCat) : current.category_id;
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ error: 'Valid category_id is required' });
    }

    const [catRows] = await pool.query('SELECT id FROM categories WHERE id = ?', [
      categoryId,
    ]);
    if (catRows.length === 0) {
      return res.status(400).json({ error: 'Category does not exist' });
    }

    const name =
      req.body.name !== undefined ? String(req.body.name).trim() : current.name;
    if (!name) {
      return res.status(400).json({ error: 'Menu item name cannot be empty' });
    }

    const description =
      req.body.description !== undefined
        ? req.body.description === null
          ? null
          : String(req.body.description).trim()
        : current.description;

    const rawPrice = req.body.price;
    const price = rawPrice !== undefined ? Number(rawPrice) : Number(current.price);
    if (Number.isNaN(price) || price < 0) {
      return res.status(400).json({ error: 'Valid non-negative price is required' });
    }

    const rawImg = req.body.image_url ?? req.body.imageUrl;
    const imageUrl =
      rawImg !== undefined
        ? rawImg === null || String(rawImg).trim() === ''
          ? null
          : String(rawImg).trim()
        : current.image_url;

    const rawAvail = req.body.is_available ?? req.body.isAvailable;
    const isAvailable =
      rawAvail !== undefined
        ? toBoolean(rawAvail, null)
        : Boolean(current.is_available);
    if (isAvailable === null) {
      return res.status(400).json({ error: 'Invalid is_available value' });
    }

    await pool.query(
      `
      UPDATE menu_items
      SET category_id = ?, name = ?, description = ?, price = ?, image_url = ?, is_available = ?
      WHERE id = ?
      `,
      [categoryId, name, description || null, price, imageUrl, isAvailable ? 1 : 0, itemId]
    );

    const [updated] = await pool.query(
      `
      SELECT
        m.id,
        m.category_id,
        c.name AS category_name,
        m.name,
        m.description,
        m.price,
        m.image_url,
        m.is_available,
        m.created_at
      FROM menu_items m
      LEFT JOIN categories c ON m.category_id = c.id
      WHERE m.id = ?
      `,
      [itemId]
    );

    res.json(updated[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/menu/:id - Delete menu item (Admin only)
router.delete('/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const itemId = Number(req.params.id);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: 'Invalid menu item id' });
    }

    const [existingRows] = await pool.query(
      'SELECT id FROM menu_items WHERE id = ?',
      [itemId]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    await pool.query('DELETE FROM menu_items WHERE id = ?', [itemId]);
    res.json({ message: 'Menu item deleted successfully', id: itemId });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res
        .status(409)
        .json({ error: 'Cannot delete menu item referenced by existing orders' });
    }
    next(err);
  }
});

module.exports = router;