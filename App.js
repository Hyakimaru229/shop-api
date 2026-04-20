require('dotenv').config();
const express = require('express');
const authRouter = require('./routes/auth');
const ordersRouter = require('./routes/orders');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(express.json());

// Публичные роуты (без токена)
app.use('/auth', authRouter);

// Защищённые роуты (с токеном)
app.use('/orders', ordersRouter);
app.use('/', ordersRouter);

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});