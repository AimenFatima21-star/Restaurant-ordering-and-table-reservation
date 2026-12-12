const express = require('express');
const router = express.Router();
const pool = require('../db');

// @route   GET /api/menu/categories
// @desc    Get all menu categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const [categories] = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    res.json(categories);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// @route   GET /api/menu
// @desc    Get all menu items with optional search, category, and availability filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, search, available } = req.query;

    let query = `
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
      JOIN categories c ON m.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    // Filter by category ID or category name
    if (category) {
      if (!isNaN(category)) {
        query += ' AND m.category_id = ?';
        params.push(Number(category));
      } else {
        query += ' AND LOWER(c.name) = LOWER(?)';
        params.push(category);
      }
    }

    // Search by item name or description
    if (search) {
      query += ' AND (m.name LIKE ? OR m.description LIKE ?)';
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern);
    }

    // Filter by availability (default: show only available items unless available=false or available=all)
    if (available === 'false' || available === '0') {
      query += ' AND m.is_available = FALSE';
    } else if (available !== 'all') {
      query += ' AND m.is_available = TRUE';
    }

    query += ' ORDER BY c.id ASC, m.name ASC';

    const [items] = await pool.query(query, params);
    res.json(items);
  } catch (err) {
    console.error('Error fetching menu items:', err);
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
});

// @route   GET /api/menu/:id
// @desc    Get a single menu item by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const [items] = await pool.query(
      `SELECT m.*, c.name AS category_name 
       FROM menu_items m 
       JOIN categories c ON m.category_id = c.id 
       WHERE m.id = ?`,
      [req.params.id]
    );

    if (items.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json(items[0]);
  } catch (err) {
    console.error('Error fetching menu item:', err);
    res.status(500).json({ error: 'Failed to fetch menu item' });
  }
});

module.exports = router;