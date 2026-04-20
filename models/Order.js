// models/Order.js
const db = require('../db'); // pool или knex — адаптируй под свой проект

const Order = {
  /**
   * Создаёт заказ из корзины пользователя.
   * Всё выполняется внутри одной транзакции — атомарно.
   */
  async checkout(userId) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      // 1. Получаем позиции корзины вместе с актуальными данными о товаре
      const { rows: cartItems } = await client.query(
        `SELECT
           ci.product_id,
           ci.quantity,
           p.price,
           p.stock,
           p.name
         FROM cart_items ci
         JOIN products p ON p.id = ci.product_id
         WHERE ci.user_id = $1
         FOR UPDATE`,        
        [userId]
      );

      // 2. Корзина пуста?
      if (cartItems.length === 0) {
        throw Object.assign(new Error('Корзина пуста'), { statusCode: 400 });
      }

      // 3. Проверяем склад по каждому товару
      for (const item of cartItems) {
        if (item.stock < item.quantity) {
          throw Object.assign(
            new Error(
              `Недостаточно товара "${item.name}": запрошено ${item.quantity}, в наличии ${item.stock}`
            ),
            { statusCode: 409 }
          );
        }
      }

      // 4. Считаем итоговую сумму
      const totalPrice = cartItems.reduce(
        (sum, item) => sum + parseFloat(item.price) * item.quantity,
        0
      );

      // 5. Создаём запись заказа
      const { rows: [order] } = await client.query(
        `INSERT INTO orders (user_id, total_price, status)
         VALUES ($1, $2, 'new')
         RETURNING *`,
        [userId, totalPrice.toFixed(2)]
      );

      // 6. Переносим позиции корзины в order_items с фиксацией цены
      for (const item of cartItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price_at_purchase)
           VALUES ($1, $2, $3, $4)`,
          [order.id, item.product_id, item.quantity, item.price]
        );

        // 7. Уменьшаем остаток на складе
        await client.query(
          `UPDATE products
           SET stock = stock - $1
           WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }

      // 8. Очищаем корзину пользователя
      await client.query(
        `DELETE FROM cart_items WHERE user_id = $1`,
        [userId]
      );

      await client.query('COMMIT');

      // Возвращаем заказ с позициями
      return Order.findByIdForUser(order.id, userId);

    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  /** Список заказов конкретного пользователя */
  async findByUser(userId) {
    const { rows } = await db.pool.query(
      `SELECT
         o.id,
         o.total_price,
         o.status,
         o.created_at,
         json_agg(
           json_build_object(
             'product_id',        oi.product_id,
             'quantity',          oi.quantity,
             'price_at_purchase', oi.price_at_purchase,
             'product_name',      p.name
           )
         ) AS items
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       JOIN products    p  ON p.id = oi.product_id
       WHERE o.user_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [userId]
    );
    return rows;
  },

  /** Один заказ — только если он принадлежит пользователю */
  async findByIdForUser(orderId, userId) {
    const { rows } = await db.pool.query(
      `SELECT
         o.id,
         o.total_price,
         o.status,
         o.created_at,
         json_agg(
           json_build_object(
             'product_id',        oi.product_id,
             'quantity',          oi.quantity,
             'price_at_purchase', oi.price_at_purchase,
             'product_name',      p.name
           )
         ) AS items
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       JOIN products    p  ON p.id = oi.product_id
       WHERE o.id = $1 AND o.user_id = $2
       GROUP BY o.id`,
      [orderId, userId]
    );
    return rows[0] || null;
  },

  /** Обновить статус (только для администратора) */
  async updateStatus(orderId, status) {
    const VALID_STATUSES = ['new', 'paid', 'shipped', 'completed', 'cancelled'];
    if (!VALID_STATUSES.includes(status)) {
      throw Object.assign(
        new Error(`Недопустимый статус. Разрешены: ${VALID_STATUSES.join(', ')}`),
        { statusCode: 400 }
      );
    }

    const { rows } = await db.pool.query(
      `UPDATE orders
       SET status = $1
       WHERE id = $2
       RETURNING *`,
      [status, orderId]
    );

    if (!rows[0]) {
      throw Object.assign(new Error('Заказ не найден'), { statusCode: 404 });
    }

    return rows[0];
  },
};

module.exports = Order;