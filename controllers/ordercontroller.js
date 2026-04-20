// controllers/orderController.js
const Order = require('../models/Order');

/**
 * POST /orders/checkout
 * Оформление заказа из корзины
 */
const checkout = async (req, res, next) => {
  try {
    const order = await Order.checkout(req.user.id);
    res.status(201).json({
      message: 'Заказ успешно создан',
      order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /my-orders
 * Список заказов текущего пользователя
 */
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.findByUser(req.user.id);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /orders/:id/status
 * Смена статуса заказа — только для администратора
 */
const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Поле "status" обязательно' });
    }

    const order = await Order.updateStatus(Number(id), status);
    res.json({ message: 'Статус обновлён', order });
  } catch (err) {
    next(err);
  }
};

module.exports = { checkout, getMyOrders, updateStatus };