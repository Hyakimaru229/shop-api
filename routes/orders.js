// routes/orders.js
const express = require('express');
const router  = express.Router();

const { checkout, getMyOrders, updateStatus } = require('../controllers/ordercontroller');
const { authenticate, requireAdmin }          = require('../middleware/auth');

// Все маршруты требуют авторизации
router.use(authenticate);

// POST /orders/checkout — оформить заказ (любой авторизованный пользователь)
router.post('/checkout', checkout);

// GET /my-orders — мои заказы
router.get('/my-orders', getMyOrders);

// PATCH /orders/:id/status — сменить статус (только администратор)
router.patch('/:id/status', requireAdmin, updateStatus);

module.exports = router;    