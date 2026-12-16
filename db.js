const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'data', 'sajidwin.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDb() {
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const fallbackSchema = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      phone TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      balance REAL NOT NULL DEFAULT 1000.00,
      referral_code TEXT UNIQUE NOT NULL,
      referred_by INTEGER NULL,
      commission_balance REAL NOT NULL DEFAULT 0.00,
      is_banned INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      account_number TEXT,
      account_title TEXT,
      trx_id TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS bets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      game TEXT NOT NULL,
      round_id TEXT,
      bet_choice TEXT NOT NULL,
      bet_amount REAL NOT NULL,
      payout REAL NOT NULL DEFAULT 0.00,
      multiplier REAL NOT NULL DEFAULT 0.00,
      status TEXT NOT NULL DEFAULT 'settled',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS wingo_rounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      period TEXT UNIQUE NOT NULL,
      result_number INTEGER,
      result_color TEXT,
      admin_override_number INTEGER NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS referral_commissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referrer_id INTEGER NOT NULL,
      referred_user_id INTEGER NOT NULL,
      bet_id INTEGER,
      commission_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `;
  const sql = fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, 'utf8') : fallbackSchema;
  db.exec(sql);

  const admin = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!admin) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (username, phone, password_hash, role, balance, referral_code)
      VALUES (?, ?, ?, 'admin', 100000, 'SAJIDADMIN')
    `).run('admin', '03000000000', hash);
    console.log('Seeded default admin -> phone: 03000000000 | password: admin123');
  }
}

initDb();
module.exports = db;
