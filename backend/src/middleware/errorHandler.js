function notFoundHandler(req, res) {
  res.status(404).json({ error: 'Route not found' });
}

function errorHandler(err, req, res, next) {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Map common MySQL errors cleanly
  if (err.code === 'ER_DUP_ENTRY') {
    status = 409;
    message = 'Duplicate record already exists';
  } else if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    status = 400;
    message = 'Referenced record does not exist';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON request body';
  }

  if (status >= 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal server error';
  }

  return res.status(status).json({ error: message });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};