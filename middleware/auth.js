// middleware/auth.js
const jwt = require('jsonwebtoken');

/**
 * Проверяет JWT-токен. При успехе кладёт payload в req.user.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ error: 'Токен отсутствует' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, role, ... }
    next();
  } catch {
    res.status(401).json({ error: 'Токен недействителен или истёк' });
  }
};

/**
 * Разрешает доступ только пользователям с ролью 'admin'.
 * Должен идти ПОСЛЕ authenticate.
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Доступ запрещён: требуются права администратора' });
  }
  next();
};

module.exports = { authenticate, requireAdmin };