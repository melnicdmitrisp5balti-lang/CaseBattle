const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./database/db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/cases', require('./routes/cases'));
app.use('/api/user', require('./routes/user'));

// Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Init DB and start server
initDb();
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
