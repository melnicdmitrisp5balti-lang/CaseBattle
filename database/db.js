const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

let db;

function getDb() {
  if (!db) {
    db = new Database(path.join(__dirname, '../casebattle.db'));
    db.pragma('journal_mode = WAL');
  }
  return db;
}

function initDb() {
  const database = getDb();

  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      balance REAL DEFAULT 0,
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      image_url TEXT,
      category TEXT,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      name TEXT NOT NULL,
      rarity TEXT NOT NULL,
      color TEXT,
      image_url TEXT,
      price REAL NOT NULL,
      chance REAL NOT NULL,
      FOREIGN KEY (case_id) REFERENCES cases(id)
    );

    CREATE TABLE IF NOT EXISTS user_inventory (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      obtained_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      sold INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Seed if empty
  const casesCount = database.prepare('SELECT COUNT(*) as cnt FROM cases').get();
  if (casesCount.cnt === 0) {
    seedData(database);
  }

  return database;
}

function seedData(database) {
  const passwordHash = bcrypt.hashSync('admin123', 10);
  const adminId = uuidv4();

  // Insert admin user
  database.prepare(`
    INSERT OR IGNORE INTO users (id, username, email, password_hash, balance)
    VALUES (?, ?, ?, ?, ?)
  `).run(adminId, 'admin', 'admin@example.com', passwordHash, 10000);

  const casesData = [
    {
      name: 'Стартовый кейс',
      description: 'Идеальный выбор для начинающих игроков',
      price: 50,
      category: 'Серийные',
      items: [
        { name: 'MP9 | Rose Iron', rarity: 'Common', color: '#4d79ff', price: 30, chance: 35 },
        { name: 'P250 | Sand Dune', rarity: 'Common', color: '#4d79ff', price: 25, chance: 30 },
        { name: 'Glock-18 | Groundwater', rarity: 'Common', color: '#4d79ff', price: 28, chance: 20 },
        { name: 'USP-S | Cortex', rarity: 'Rare', color: '#8847ff', price: 80, chance: 8 },
        { name: 'AK-47 | Safari Mesh', rarity: 'Rare', color: '#8847ff', price: 95, chance: 5 },
        { name: 'M4A4 | Asiimov', rarity: 'Epic', color: '#d32ce6', price: 250, chance: 1.5 },
        { name: 'AWP | Neo-Noir', rarity: 'Legendary', color: '#eb4b4b', price: 800, chance: 0.5 },
      ]
    },
    {
      name: 'Городской кейс',
      description: 'Скины в городском стиле',
      price: 150,
      category: 'Серийные',
      items: [
        { name: 'Nova | Antique', rarity: 'Common', color: '#4d79ff', price: 80, chance: 30 },
        { name: 'MP7 | Urban Hazard', rarity: 'Common', color: '#4d79ff', price: 75, chance: 25 },
        { name: 'Tec-9 | Isaac', rarity: 'Common', color: '#4d79ff', price: 70, chance: 20 },
        { name: 'AUG | Midnight Lily', rarity: 'Rare', color: '#8847ff', price: 200, chance: 12 },
        { name: 'SG 553 | Colony IV', rarity: 'Rare', color: '#8847ff', price: 220, chance: 8 },
        { name: 'M4A1-S | Leaded Glass', rarity: 'Epic', color: '#d32ce6', price: 650, chance: 3 },
        { name: 'AK-47 | Neon Revolution', rarity: 'Legendary', color: '#eb4b4b', price: 2000, chance: 2 },
      ]
    },
    {
      name: 'Имиджевый кейс',
      description: 'Стильные скины для истинных модников',
      price: 300,
      category: 'Имидж',
      items: [
        { name: 'Desert Eagle | Cobalt Disruption', rarity: 'Common', color: '#4d79ff', price: 150, chance: 28 },
        { name: 'Five-SeveN | Flame Test', rarity: 'Common', color: '#4d79ff', price: 140, chance: 25 },
        { name: 'P90 | Death by Kitty', rarity: 'Rare', color: '#8847ff', price: 350, chance: 20 },
        { name: 'FAMAS | Djinn', rarity: 'Rare', color: '#8847ff', price: 400, chance: 15 },
        { name: 'M4A4 | In Living Color', rarity: 'Epic', color: '#d32ce6', price: 900, chance: 8 },
        { name: 'AWP | The Prince', rarity: 'Epic', color: '#d32ce6', price: 1200, chance: 3 },
        { name: 'AK-47 | Gold Arabesque', rarity: 'Legendary', color: '#eb4b4b', price: 5000, chance: 1 },
      ]
    },
    {
      name: 'Фирменный кейс',
      description: 'Фирменные скины высшего качества',
      price: 500,
      category: 'Фирменные',
      items: [
        { name: 'MAC-10 | Neon Rider', rarity: 'Common', color: '#4d79ff', price: 250, chance: 25 },
        { name: 'UMP-45 | Primal Saber', rarity: 'Common', color: '#4d79ff', price: 230, chance: 22 },
        { name: 'Galil AR | Cerberus', rarity: 'Rare', color: '#8847ff', price: 600, chance: 20 },
        { name: 'P2000 | Urban Hazard', rarity: 'Rare', color: '#8847ff', price: 580, chance: 15 },
        { name: 'MP5-SD | Phosphor', rarity: 'Epic', color: '#d32ce6', price: 1500, chance: 10 },
        { name: 'M4A1-S | Nightmare', rarity: 'Epic', color: '#d32ce6', price: 2000, chance: 5 },
        { name: 'AWP | Gungnir', rarity: 'Legendary', color: '#eb4b4b', price: 15000, chance: 3 },
      ]
    },
    {
      name: 'Ножевой кейс',
      description: 'Элитные ножи и оружие ближнего боя',
      price: 800,
      category: 'Ножевые',
      items: [
        { name: 'Navaja Knife | Forest DDPAT', rarity: 'Common', color: '#4d79ff', price: 400, chance: 25 },
        { name: 'Ursus Knife | Night Stripe', rarity: 'Common', color: '#4d79ff', price: 420, chance: 20 },
        { name: 'Stiletto Knife | Ultraviolet', rarity: 'Rare', color: '#8847ff', price: 1000, chance: 20 },
        { name: 'Talon Knife | Safari Mesh', rarity: 'Rare', color: '#8847ff', price: 1200, chance: 15 },
        { name: 'Falchion Knife | Slaughter', rarity: 'Epic', color: '#d32ce6', price: 3000, chance: 10 },
        { name: 'Flip Knife | Marble Fade', rarity: 'Epic', color: '#d32ce6', price: 5000, chance: 7 },
        { name: 'Karambit | Doppler', rarity: 'Legendary', color: '#e4ae39', price: 25000, chance: 3 },
      ]
    },
    {
      name: 'Спортивный кейс',
      description: 'Динамичные и яркие спортивные скины',
      price: 200,
      category: 'Спортивные',
      items: [
        { name: 'P250 | Splash', rarity: 'Common', color: '#4d79ff', price: 90, chance: 30 },
        { name: 'Dual Berettas | Hemoglobin', rarity: 'Common', color: '#4d79ff', price: 85, chance: 25 },
        { name: 'CZ75-Auto | Tacticat', rarity: 'Rare', color: '#8847ff', price: 300, chance: 20 },
        { name: 'MP9 | Hot Rod', rarity: 'Rare', color: '#8847ff', price: 350, chance: 15 },
        { name: 'AK-47 | Fuel Injector', rarity: 'Epic', color: '#d32ce6', price: 1200, chance: 7 },
        { name: 'M4A4 | Hellfire', rarity: 'Epic', color: '#d32ce6', price: 1500, chance: 2 },
        { name: 'AWP | Dragon Lore', rarity: 'Legendary', color: '#eb4b4b', price: 50000, chance: 1 },
      ]
    },
    {
      name: 'Премиум кейс',
      description: 'Самые редкие и дорогостоящие предметы',
      price: 1000,
      category: 'Фирменные',
      items: [
        { name: 'Glock-18 | Candy Apple', rarity: 'Common', color: '#4d79ff', price: 500, chance: 25 },
        { name: 'USP-S | Lead Conduit', rarity: 'Common', color: '#4d79ff', price: 480, chance: 20 },
        { name: 'AUG | Stymphalian', rarity: 'Rare', color: '#8847ff', price: 1500, chance: 20 },
        { name: 'SG 553 | Phantom', rarity: 'Rare', color: '#8847ff', price: 1600, chance: 15 },
        { name: 'AK-47 | Wild Lotus', rarity: 'Epic', color: '#d32ce6', price: 5000, chance: 10 },
        { name: 'M4A1-S | Welcome to the Jungle', rarity: 'Epic', color: '#d32ce6', price: 6000, chance: 7 },
        { name: 'AWP | Medusa', rarity: 'Legendary', color: '#eb4b4b', price: 30000, chance: 3 },
      ]
    },
    {
      name: 'VIP кейс',
      description: 'Эксклюзивные предметы только для VIP игроков',
      price: 2000,
      category: 'Имидж',
      items: [
        { name: 'P90 | Trigon', rarity: 'Common', color: '#4d79ff', price: 800, chance: 25 },
        { name: 'FAMAS | Mecha Industries', rarity: 'Common', color: '#4d79ff', price: 750, chance: 20 },
        { name: 'Galil AR | Firefight', rarity: 'Rare', color: '#8847ff', price: 2500, chance: 20 },
        { name: 'AUG | Amber Slipstream', rarity: 'Rare', color: '#8847ff', price: 2800, chance: 15 },
        { name: 'M4A4 | Desolate Space', rarity: 'Epic', color: '#d32ce6', price: 7000, chance: 10 },
        { name: 'AK-47 | Case Hardened', rarity: 'Epic', color: '#d32ce6', price: 8000, chance: 7 },
        { name: 'Karambit | Case Hardened', rarity: 'Legendary', color: '#e4ae39', price: 80000, chance: 3 },
      ]
    },
    {
      name: 'Новогодний кейс',
      description: 'Праздничные скины к Новому году',
      price: 350,
      category: 'Серийные',
      items: [
        { name: 'Desert Eagle | Midnight Storm', rarity: 'Common', color: '#4d79ff', price: 160, chance: 28 },
        { name: 'MP7 | Bloodsport', rarity: 'Common', color: '#4d79ff', price: 150, chance: 24 },
        { name: 'Five-SeveN | Fowl Play', rarity: 'Rare', color: '#8847ff', price: 500, chance: 20 },
        { name: 'Tec-9 | Toxic', rarity: 'Rare', color: '#8847ff', price: 550, chance: 15 },
        { name: 'M4A1-S | Player Two', rarity: 'Epic', color: '#d32ce6', price: 2500, chance: 8 },
        { name: 'AK-47 | Fire Serpent', rarity: 'Epic', color: '#d32ce6', price: 8000, chance: 4 },
        { name: 'AWP | Fade', rarity: 'Legendary', color: '#eb4b4b', price: 20000, chance: 1 },
      ]
    },
    {
      name: 'Элитный ножевой',
      description: 'Самые престижные ножи в игре',
      price: 1500,
      category: 'Ножевые',
      items: [
        { name: 'Falchion Knife | Urban Masked', rarity: 'Common', color: '#4d79ff', price: 700, chance: 22 },
        { name: 'Shadow Daggers | Forest DDPAT', rarity: 'Common', color: '#4d79ff', price: 680, chance: 20 },
        { name: 'Bowie Knife | Stained', rarity: 'Rare', color: '#8847ff', price: 2000, chance: 20 },
        { name: 'Butterfly Knife | Safari Mesh', rarity: 'Rare', color: '#8847ff', price: 5000, chance: 15 },
        { name: 'M9 Bayonet | Lore', rarity: 'Epic', color: '#d32ce6', price: 10000, chance: 10 },
        { name: 'Bayonet | Marble Fade', rarity: 'Epic', color: '#d32ce6', price: 15000, chance: 7 },
        { name: 'Karambit | Fade', rarity: 'Legendary', color: '#e4ae39', price: 100000, chance: 6 },
      ]
    },
  ];

  const insertCase = database.prepare(`INSERT INTO cases (id, name, description, price, category, is_active) VALUES (?, ?, ?, ?, ?, 1)`);
  const insertItem = database.prepare(`INSERT INTO items (id, case_id, name, rarity, color, price, chance) VALUES (?, ?, ?, ?, ?, ?, ?)`);

  for (const c of casesData) {
    const caseId = uuidv4();
    insertCase.run(caseId, c.name, c.description, c.price, c.category);
    for (const item of c.items) {
      insertItem.run(uuidv4(), caseId, item.name, item.rarity, item.color, item.price, item.chance);
    }
  }
}

module.exports = { getDb, initDb };
