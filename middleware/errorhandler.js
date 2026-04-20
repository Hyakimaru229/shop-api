// middleware/errorHandler.js

/**
 * Централизованный обработчик ошибок Express.
 * Все контроллеры пробрасывают ошибки через next(err).
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(`[${new Date().toISOString()}] ${err.message}`, err.stack);

  const statusCode = err.statusCode || 500;
  const message    = statusCode < 500 ? err.message : 'Внутренняя ошибка сервера';

  res.status(statusCode).json({ error: message });
};

module.exports = errorHandler;