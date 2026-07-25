const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

// OAuth обмен токена
app.post('/v1/oauth/exchange', (req, res) => {
  res.json({ status: 'ok', token: 'test_token', user_id: '1' });
});

// Активация подписки
app.post('/v1/activate', (req, res) => {
  res.json({ status: 'ok', type: 'full', days: 30 });
});

// Активация пробного периода
app.post('/v1/activate/trial', (req, res) => {
  res.json({ status: 'ok', type: 'trial', days: 7 });
});

// Применение промокода
app.post('/v1/codes/apply', (req, res) => {
  res.json({ status: 'ok', type: 'trial', days: 30 });
});

// Конфигурация
app.get('/v1/config', (req, res) => {
  res.json({
    yandex_domains: ['yandex.ru'],
    yandex_domains_blank: []
  });
});

// Статус платежа
app.get('/v1/pay/status', (req, res) => {
  res.json({ status: 'pending' });
});
app.post('/v1/pay/status', (req, res) => {
  res.json({ status: 'pending' });
});

// Создание платежа
app.post('/v1/pay/create', (req, res) => {
  res.json({ status: 'pending', payment_id: 'test' });
});

// Реферальная программа
app.post('/v1/referral', (req, res) => {
  res.json({ status: 'ok', code: 'S8TEST' });
});

// Проверка версии приложения
app.get('/v1/app/store-release', (req, res) => {
  res.json({ version: '1.0.0' });
});

// Оффлайн сессия
app.post('/v1/offline/y3-session', (req, res) => {
  res.json({ status: 'ok' });
});

// Push-уведомления
app.post('/v1/push/register', (req, res) => {
  res.json({ status: 'ok' });
});

// Health-события (логи/ошибки)
app.post('/v1/health-events', (req, res) => {
  res.json({ status: 'ok' });
});

// Heartbeat
app.post('/v1/heartbeat', (req, res) => {
  res.json({ status: 'ok' });
});

// Обработка неизвестных маршрутов
app.all('*', (req, res) => {
  console.log(`404: ${req.method} ${req.path}`);
  res.status(404).json({ status: 'error', reason: 'not_found' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
