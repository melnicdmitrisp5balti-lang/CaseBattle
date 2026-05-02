const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const authMiddleware = require('../middleware/auth');

// GET /api/user/profile
router.get('/profile', authMiddleware, (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id, username, email, balance, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'Пользователь не найден' });
  const inventoryCount = db.prepare('SELECT COUNT(*) as cnt FROM user_inventory WHERE user_id = ? AND sold = 0').get(req.user.id);
  const totalWon = db.prepare('SELECT COALESCE(SUM(i.price), 0) as total FROM user_inventory ui JOIN items i ON ui.item_id = i.id WHERE ui.user_id = ? AND ui.sold = 0').get(req.user.id);
  res.json({ success: true, data: { ...user, inventoryCount: inventoryCount.cnt, totalInventoryValue: totalWon.total } });
});

// GET /api/user/inventory
router.get('/inventory', authMiddleware, (req, res) => {
  const db = getDb();
  const inventory = db.prepare(`
    SELECT ui.id as inventory_id, ui.obtained_at, ui.sold,
           i.id as item_id, i.name, i.rarity, i.color, i.price, i.image_url,
           c.name as case_name
    FROM user_inventory ui
    JOIN items i ON ui.item_id = i.id
    JOIN cases c ON i.case_id = c.id
    WHERE ui.user_id = ? AND ui.sold = 0
    ORDER BY ui.obtained_at DESC
  `).all(req.user.id);
  res.json({ success: true, data: inventory });
});

// GET /api/user/transactions
router.get('/transactions', authMiddleware, (req, res) => {
  const db = getDb();
  const transactions = db.prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.id);
  res.json({ success: true, data: transactions });
});

// POST /api/user/sell/:itemId
router.post('/sell/:itemId', authMiddleware, (req, res) => {
  const db = getDb();
  const invItem = db.prepare('SELECT * FROM user_inventory WHERE id = ? AND user_id = ? AND sold = 0').get(req.params.itemId, req.user.id);
  if (!invItem) return res.status(404).json({ success: false, message: 'Предмет не найден' });
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(invItem.item_id);
  if (!item) return res.status(404).json({ success: false, message: 'Предмет не найден' });

  db.prepare('UPDATE user_inventory SET sold = 1 WHERE id = ?').run(invItem.id);
  db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(item.price, req.user.id);
  db.prepare('INSERT INTO transactions (id, user_id, type, amount, description) VALUES (?, ?, ?, ?, ?)').run(
    uuidv4(), req.user.id, 'item_sell', item.price, `Продажа: ${item.name}`
  );

  const updatedUser = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);
  res.json({ success: true, data: { newBalance: updatedUser.balance } });
});

// POST /api/user/deposit
router.post('/deposit', authMiddleware, (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0 || amount > 100000) {
    return res.status(400).json({ success: false, message: 'Некорректная сумма (1-100000)' });
  }

  const db = getDb();
  db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(amount, req.user.id);
  db.prepare('INSERT INTO transactions (id, user_id, type, amount, description) VALUES (?, ?, ?, ?, ?)').run(
    uuidv4(), req.user.id, 'deposit', amount, `Пополнение баланса на ${amount}₽`
  );

  const updatedUser = db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id);
  res.json({ success: true, data: { newBalance: updatedUser.balance } });
});

module.exports = router;
