const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const authMiddleware = require('../middleware/auth');

// GET /api/cases/categories
router.get('/categories', (req, res) => {
  const db = getDb();
  const cats = db.prepare('SELECT DISTINCT category FROM cases WHERE is_active = 1').all();
  res.json({ success: true, data: cats.map(c => c.category) });
});

// GET /api/cases
router.get('/', (req, res) => {
  const db = getDb();
  const { category } = req.query;
  let query = 'SELECT * FROM cases WHERE is_active = 1';
  const params = [];
  if (category && category !== 'Все') {
    query += ' AND category = ?';
    params.push(category);
  }
  const cases = db.prepare(query).all(...params);
  res.json({ success: true, data: cases });
});

// GET /api/cases/:id
router.get('/:id', (req, res) => {
  const db = getDb();
  const c = db.prepare('SELECT * FROM cases WHERE id = ?').get(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Кейс не найден' });
  const items = db.prepare('SELECT * FROM items WHERE case_id = ?').all(req.params.id);
  res.json({ success: true, data: { ...c, items } });
});

// POST /api/cases/:id/open
router.post('/:id/open', authMiddleware, (req, res) => {
  const db = getDb();
  const c = db.prepare('SELECT * FROM cases WHERE id = ? AND is_active = 1').get(req.params.id);
  if (!c) return res.status(404).json({ success: false, message: 'Кейс не найден' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'Пользователь не найден' });
  if (user.balance < c.price) return res.status(400).json({ success: false, message: 'Недостаточно средств' });

  const items = db.prepare('SELECT * FROM items WHERE case_id = ?').all(c.id);
  if (!items.length) return res.status(500).json({ success: false, message: 'Предметы не найдены' });

  // Weighted random selection
  const totalChance = items.reduce((sum, item) => sum + item.chance, 0);
  let rand = Math.random() * totalChance;
  let wonItem = items[items.length - 1];
  for (const item of items) {
    rand -= item.chance;
    if (rand <= 0) { wonItem = item; break; }
  }

  // Deduct balance
  db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(c.price, user.id);
  // Add to inventory
  const invId = uuidv4();
  db.prepare('INSERT INTO user_inventory (id, user_id, item_id) VALUES (?, ?, ?)').run(invId, user.id, wonItem.id);
  // Record transaction
  db.prepare('INSERT INTO transactions (id, user_id, type, amount, description) VALUES (?, ?, ?, ?, ?)').run(
    uuidv4(), user.id, 'case_open', -c.price, `Открытие кейса: ${c.name}`
  );

  const updatedUser = db.prepare('SELECT id, username, email, balance FROM users WHERE id = ?').get(user.id);
  res.json({ success: true, data: { wonItem, newBalance: updatedUser.balance, inventoryId: invId } });
});

module.exports = router;
