const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 8000;

app.use(cors());
app.use(express.json());

// ============ АВТОРИЗАЦИЯ ============
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const tokens = {};

app.post('/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    const token = crypto.randomUUID();
    tokens[token] = Date.now() + 86400000; // 24 часа
    res.json({ status: 'ok', token });
  } else {
    res.status(401).json({ status: 'error', reason: 'wrong_password' });
  }
});

// Middleware проверки токена
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (tokens[token] && tokens[token] > Date.now()) {
    next();
  } else {
    res.status(401).json({ status: 'error', reason: 'unauthorized' });
  }
}

// ============ API ДЛЯ ПРИЛОЖЕНИЯ ============
app.post('/v1/oauth/exchange', (req, res) => {
  res.json({ status: 'ok', token: 'test_token', user_id: '1' });
});

app.post('/v1/activate', (req, res) => {
  res.json({ status: 'ok', type: 'full', days: 30 });
});

app.post('/v1/activate/trial', (req, res) => {
  res.json({ status: 'ok', type: 'trial', days: 7 });
});

app.post('/v1/codes/apply', (req, res) => {
  res.json({ status: 'ok', type: 'trial', days: 30 });
});

app.get('/v1/config', (req, res) => {
  res.json({ yandex_domains: ['yandex.ru'], yandex_domains_blank: [] });
});

app.get('/v1/pay/status', (req, res) => res.json({ status: 'pending' }));
app.post('/v1/pay/status', (req, res) => res.json({ status: 'pending' }));
app.post('/v1/pay/create', (req, res) => res.json({ status: 'pending', payment_id: 'test' }));
app.post('/v1/referral', (req, res) => res.json({ status: 'ok', code: 'S8TEST' }));
app.get('/v1/app/store-release', (req, res) => res.json({ version: '1.0.0' }));
app.post('/v1/offline/y3-session', (req, res) => res.json({ status: 'ok' }));
app.post('/v1/push/register', (req, res) => res.json({ status: 'ok' }));
app.post('/v1/health-events', (req, res) => res.json({ status: 'ok' }));
app.post('/v1/heartbeat', (req, res) => res.json({ status: 'ok' }));

// ============ АДМИН API (заглушки) ============
app.get('/admin/api/stats', auth, (req, res) => {
  res.json({ total: 0, active: 0, expired: 0, blocked: 0, pendingPayments: 0, activeDriversToday: 0, referrals: 0, revenue: 0 });
});

app.get('/admin/api/users', auth, (req, res) => {
  res.json({ rows: [], total: 0, limit: 20, offset: 0 });
});

app.post('/admin/api/users/:id/subscribe', auth, (req, res) => res.json({ status: 'ok' }));
app.post('/admin/api/users/:id/revoke-days', auth, (req, res) => res.json({ status: 'ok' }));
app.post('/admin/api/users/:id/block', auth, (req, res) => res.json({ status: 'ok' }));
app.post('/admin/api/users/:id/unblock', auth, (req, res) => res.json({ status: 'ok' }));
app.get('/admin/api/users/:id', auth, (req, res) => res.json({ id: req.params.id, subscriptions: [] }));
app.post('/admin/api/subscriptions/extend-all', auth, (req, res) => res.json({ days: req.body.days, extended: 0, granted: 0, skipped_blocked: 0, total: 0 }));
app.get('/admin/api/active', auth, (req, res) => res.json({ rows: [], total: 0, limit: 20, offset: 0, summary: { active_drivers: 0 }, history: [] }));
app.get('/admin/api/referrals', auth, (req, res) => res.json({ rows: [], total: 0 }));
app.get('/admin/api/promo-codes', auth, (req, res) => res.json({ rows: [], total: 0, summary: { total: 0, unused: 0, used: 0, disabled: 0 } }));
app.post('/admin/api/promo-codes/generate', auth, (req, res) => {
  res.setHeader('Content-Type', 'text/plain');
  res.send('S8-TEST-CODE\n30 дней\n');
});
app.get('/admin/api/order-history/analytics', auth, (req, res) => res.json({ summary: {}, worst_orders: [] }));
app.get('/admin/api/order-history', auth, (req, res) => res.json({ rows: [], total: 0, summary: {} }));
app.get('/admin/api/cities', auth, (req, res) => res.json({ rows: [], total: 0, summary: {} }));
app.get('/admin/api/health-events', auth, (req, res) => res.json({ rows: [], total: 0, summary: {} }));
app.get('/admin/api/sales-stats', auth, (req, res) => res.json({ revenueByDay: [], newUsersByDay: [], subsByDay: [], revenueByType: [] }));
app.get('/admin/api/payments', auth, (req, res) => res.json({ rows: [], total: 0 }));
app.get('/admin/api/push/status', auth, (req, res) => res.json({ configured: false, registered: 0, total_devices: 0, devices_with_error: 0 }));
app.get('/admin/api/push/history', auth, (req, res) => res.json({ rows: [], total: 0 }));
app.post('/admin/api/push/send', auth, (req, res) => res.json({ sent: 0, failed: 0, total: 0 }));

// Универсальный обработчик для остальных админ-путей
app.all('/admin/api/*', auth, (req, res) => res.json({ status: 'ok', rows: [], total: 0 }));

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
