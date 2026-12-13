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

// GET /api/categories - List all categories
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, description FROM categories ORDER BY id ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/categories - Create category (Admin only)
router.post('/', protect, requireAdmin, async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const description =
      req.body.description !== undefined ? String(req.body.description).trim() : null;

    if (!name) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const [result] = await pool.query(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name, description || null]
    );

    const [created] = await pool.query(
      'SELECT id, name, description FROM categories WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(created[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Category name already exists' });
    }
    next(err);
  }
});

// PUT /api/categories/:id - Update category (Admin only)
router.put('/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ error: 'Invalid category id' });
    }

    const [existingRows] = await pool.query(
      'SELECT id, name, description FROM categories WHERE id = ?',
      [categoryId]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const current = existingRows[0];
    const name =
      req.body.name !== undefined ? String(req.body.name).trim() : current.name;
    const description =
      req.body.description !== undefined
        ? req.body.description === null
          ? null
          : String(req.body.description).trim()
        : current.description;

    if (!name) {
      return res.status(400).json({ error: 'Category name cannot be empty' });
    }

    await pool.query(
      'UPDATE categories SET name = ?, description = ? WHERE id = ?',
      [name, description || null, categoryId]
    );

    const [updated] = await pool.query(
      'SELECT id, name, description FROM categories WHERE id = ?',
      [categoryId]
    );

    res.json(updated[0]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Category name already exists' });
    }
    next(err);
  }
});

// DELETE /api/categories/:id - Delete category (Admin only)
router.delete('/:id', protect, requireAdmin, async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ error: 'Invalid category id' });
    }

    const [existingRows] = await pool.query(
      'SELECT id FROM categories WHERE id = ?',
      [categoryId]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [categoryId]);
    res.json({ message: 'Category deleted successfully', id: categoryId });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res
        .status(409)
        .json({ error: 'Cannot delete category while menu items reference it' });
    }
    next(err);
  }
});

module.exports = router;