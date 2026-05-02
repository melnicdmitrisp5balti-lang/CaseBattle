const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { getDb } = require('../database/db');
const authMiddleware = require('../middleware/auth');

const JWT_SECRET = 'casebattle_secret_2024';

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ success: false, message: 'Заполните все поля' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Пароль должен быть не менее 6 символов' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
  if (existing) {
    return res.status(400).json({ success: false, message: 'Пользователь с таким email или именем уже существует' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const userId = uuidv4();

  db.prepare('INSERT INTO users (id, username, email, password_hash, balance) VALUES (?, ?, ?, ?, ?)').run(userId, username, email, passwordHash, 1000);

  const token = jwt.sign({ id: userId, username }, JWT_SECRET, { expiresIn: '7d' });
  const user = db.prepare('SELECT id, username, email, balance, avatar, created_at FROM users WHERE id = ?').get(userId);

  res.json({ success: true, data: { token, user } });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Заполните все поля' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(email, email);
  if (!user) {
    return res.status(400).json({ success: false, message: 'Неверные учетные данные' });
  }

  const isMatch = bcrypt.compareSync(password, user.password_hash);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'Неверные учетные данные' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
  const { password_hash, ...userData } = user;

  res.json({ success: true, data: { token, user: userData } });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id, username, email, balance, avatar, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'Пользователь не найден' });
  }
  res.json({ success: true, data: user });
});

module.exports = router;
