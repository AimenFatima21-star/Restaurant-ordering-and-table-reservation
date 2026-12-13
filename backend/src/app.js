const express = require('express');
const cors = require('cors');
require('dotenv').config();

// This imports your database
const pool = require('./db'); 

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// Request Logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Mount your auth routes!
// NOTE: Make sure this file name matches exactly what is in your routes folder!
app.use('/api/auth', require('./routes/auth.routes')); 
app.use('/api/categories', require('./routes/categories.routes'));
app.use('/api/menu', require('./routes/menu.routes'));
app.use('/api/tables', require('./routes/availability.routes'));
app.use('/api/tables', require('./routes/tables.routes'));
app.use('/api/menu', require('./routes/menu.routes'));
app.use('/api/orders', require('./routes/orders.routes'));
app.use('/api/reservations', require('./routes/reservations.routes'));
app.use('/api/orders', require('./routes/kitchen.routes'));

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// THIS IS THE MOST IMPORTANT PART - IT STARTS THE SERVER
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});