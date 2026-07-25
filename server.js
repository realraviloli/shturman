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
    tokens[token] = Date.now() + 86400000;
    res.json({ status: 'ok', token });
  } else {
    res.status(401).json({ status: 'error', reason: 'wrong_password' });
  }
});

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (tokens[token] && tokens[token] > Date.now()) {
    next();
  } else {
    res.status(401).json({ status: 'error', reason: 'unauthorized' });
  }
}

// Вспомогательная функция для получения timestamp через N дней
function expiresInDays(days) {
  return Math.floor(Date.now() / 1000) + (days * 86400);
}

// ============ API ДЛЯ ПРИЛОЖЕНИЯ ============

// Обмен OAuth токена
app.post('/v1/oauth/exchange', (req, res) => {
  const oauthToken = (req.headers.authorization || '').replace('OAuth ', '');
  console.log('OAuth exchange:', oauthToken?.substring(0, 20) + '...');
  
  res.json({
    status: 'ok',
    token: 'app_token_' + crypto.randomUUID(),
    user_id: '1'
  });
});

// Активация подписки (ОСНОВНОЙ)
app.post('/v1/activate', (req, res) => {
  const { device_id } = req.body;
  console.log('Activate:', device_id);
  
  res.json({
    status: 'active',
    reason: '',
    license_type: 'full',
    expires_at: expiresInDays(30)
  });
});

// Активация пробного периода (ТРИАЛ)
app.post('/v1/activate/trial', (req, res) => {
  const { device_id } = req.body;
  console.log('Activate trial:', device_id);
  
  res.json({
    status: 'active',
    reason: '',
    license_type: 'trial',
    expires_at: expiresInDays(7)
  });
});

// Применение промокода
app.post('/v1/codes/apply', (req, res) => {
  const { code } = req.body;
  console.log('Apply code:', code);
  
  // Проверяем код
  if (code && code.startsWith('S8-')) {
    res.json({
      status: 'ok',
      reason: '',
      type: 'trial',
      days: 30
    });
  } else {
    res.json({
      status: 'error',
      reason: 'invalid_code',
      type: '',
      days: 0
    });
  }
});

// Конфигурация приложения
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
  res.json({ 
    status: 'pending', 
    payment_id: 'pay_' + crypto.randomUUID().substring(0, 8)
  });
});

// Реферальная программа
app.post('/v1/referral', (req, res) => {
  res.json({ 
    status: 'ok', 
    code: 'S8REF' + Math.random().toString(36).substring(2, 8).toUpperCase()
  });
});

// Проверка версии приложения
app.get('/v1/app/store-release', (req, res) => {
  res.json({ 
    version: '1.0.0',
    url: 'https://apps.rustore.ru/app/ru.s8.price'
  });
});

// Оффлайн сессия
app.post('/v1/offline/y3-session', (req, res) => {
  res.json({ status: 'ok' });
});

// Push-регистрация
app.post('/v1/push/register', (req, res) => {
  const { device_id, push_token } = req.body;
  console.log('Push register:', device_id);
  res.json({ status: 'ok' });
});

// Health-события (логи/ошибки)
app.post('/v1/health-events', (req, res) => {
  res.json({ status: 'ok' });
});

// Heartbeat
app.post('/v1/heartbeat', (req, res) => {
  res.json({ status: 'ok', server_time: Math.floor(Date.now() / 1000) });
});

// ============ АДМИН API ============

app.get('/admin/api/stats', auth, (req, res) => {
  res.json({ 
    total: 0, active: 0, expired: 0, blocked: 0, 
    pendingPayments: 0, activeDriversToday: 0, referrals: 0, revenue: 0 
  });
});

app.get('/admin/api/users', auth, (req, res) => {
  res.json({ rows: [], total: 0, limit: 20, offset: 0 });
});

app.post('/admin/api/users/:id/subscribe', auth, (req, res) => res.json({ status: 'ok' }));
app.post('/admin/api/users/:id/revoke-days', auth, (req, res) => res.json({ status: 'ok' }));
app.post('/admin/api/users/:id/block', auth, (req, res) => res.json({ status: 'ok' }));
app.post('/admin/api/users/:id/unblock', auth, (req, res) => res.json({ status: 'ok' }));
app.get('/admin/api/users/:id', auth, (req, res) => res.json({ 
  id: req.params.id, 
  email: 'test@test.com',
  yandex_uid: '12345678',
  display_name: 'Тестовый',
  current_subscription: { status: 'active', expires_at: expiresInDays(30), effective_status: 'active' },
  subscriptions: [] 
}));
app.post('/admin/api/subscriptions/extend-all', auth, (req, res) => res.json({ 
  days: req.body.days, extended: 0, granted: 0, skipped_blocked: 0, total: 0 
}));
app.get('/admin/api/active', auth, (req, res) => res.json({ 
  rows: [], total: 0, limit: 20, offset: 0, 
  summary: { active_drivers: 0 }, history: [] 
}));
app.get('/admin/api/referrals', auth, (req, res) => res.json({ rows: [], total: 0 }));
app.get('/admin/api/promo-codes', auth, (req, res) => res.json({ 
  rows: [], total: 0, 
  summary: { total: 0, unused: 0, used: 0, disabled: 0 } 
}));
app.post('/admin/api/promo-codes/generate', auth, (req, res) => {
  const { count = 100, days = 30, prefix = 'S8', comment = '' } = req.body;
  let codes = '';
  for (let i = 0; i < count; i++) {
    codes += `${prefix}-${crypto.randomUUID().substring(0, 8).toUpperCase()}\n`;
  }
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=s8-promo-codes.txt');
  res.send(`${count} промокодов\n${days} дней подписки\n${comment ? comment + '\n' : ''}\n${codes}`);
});
app.get('/admin/api/order-history/analytics', auth, (req, res) => res.json({ summary: {}, worst_orders: [] }));
app.get('/admin/api/order-history', auth, (req, res) => res.json({ rows: [], total: 0, summary: {} }));
app.get('/admin/api/cities', auth, (req, res) => res.json({ rows: [], total: 0, summary: {} }));
app.get('/admin/api/health-events', auth, (req, res) => res.json({ rows: [], total: 0, summary: {} }));
app.get('/admin/api/sales-stats', auth, (req, res) => res.json({ 
  revenueByDay: [], newUsersByDay: [], subsByDay: [], revenueByType: [] 
}));
app.get('/admin/api/payments', auth, (req, res) => res.json({ rows: [], total: 0 }));
app.get('/admin/api/push/status', auth, (req, res) => res.json({ 
  configured: false, registered: 0, total_devices: 0, devices_with_error: 0 
}));
app.get('/admin/api/push/history', auth, (req, res) => res.json({ rows: [], total: 0 }));
app.post('/admin/api/push/send', auth, (req, res) => res.json({ sent: 0, failed: 0, total: 0 }));

// Универсальный обработчик для неперехваченных админ-путей
app.all('/admin/api/*', auth, (req, res) => {
  res.json({ status: 'ok', rows: [], total: 0 });
});

// Обработка неизвестных маршрутов
app.all('*', (req, res) => {
  console.log(`404: ${req.method} ${req.path}`);
  res.status(404).json({ status: 'error', reason: 'not_found' });
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
