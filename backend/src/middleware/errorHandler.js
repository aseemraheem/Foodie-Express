const { ZodError } = require('zod');

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  // PostgreSQL unique violation
  if (err.code === '23505') {
    return res.status(409).json({ error: 'A record with this unique value already exists.' });
  }
  // PostgreSQL invalid UUID syntax
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Invalid identifier format.' });
  }
  // PostgreSQL FK violation
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referenced record does not exist or cannot be removed while in use.' });
  }

  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[API Error]', err);
  }
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
  });
}

module.exports = { notFoundHandler, errorHandler };
