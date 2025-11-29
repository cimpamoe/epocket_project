const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'epocket.db');
let db = null;

const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        reject(err);
        return;
      }
      console.log('Connected to SQLite database');
      createTables().then(resolve).catch(reject);
    });
  });
};

const createTables = () => {
  return new Promise((resolve, reject) => {
    // Students table
    db.run(`CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      photo_url TEXT,
      balance DECIMAL(10,2) DEFAULT 0.00,
      daily_limit DECIMAL(10,2) DEFAULT 10000.00,
      weekly_limit DECIMAL(10,2) DEFAULT 25000.00,
      parent_phone TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Vendors table
    db.run(`CREATE TABLE IF NOT EXISTS vendors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vendor_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      type TEXT CHECK(type IN ('canteen', 'bookstore', 'library', 'events')),
      location TEXT,
      is_active BOOLEAN DEFAULT 1
    )`);

    // Transactions table
    db.run(`CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id TEXT UNIQUE NOT NULL,
      student_id TEXT NOT NULL,
      vendor_id TEXT NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      category TEXT CHECK(category IN ('canteen', 'bookstore', 'library', 'events')),
      status TEXT DEFAULT 'completed',
      photo_verified BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students (student_id),
      FOREIGN KEY (vendor_id) REFERENCES vendors (vendor_id)
    )`);

    // Parent controls table
    db.run(`CREATE TABLE IF NOT EXISTS parent_controls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT UNIQUE NOT NULL,
      parent_phone TEXT NOT NULL,
      daily_canteen_limit DECIMAL(10,2) DEFAULT 10000.00,
      weekly_bookstore_limit DECIMAL(10,2) DEFAULT 25000.00,
      single_transaction_limit DECIMAL(10,2) DEFAULT 15000.00,
      receive_sms_alerts BOOLEAN DEFAULT 1,
      FOREIGN KEY (student_id) REFERENCES students (student_id)
    )`);

    console.log('Database tables initialized');
    resolve();
  });
};

const getDb = () => db;

module.exports = { initializeDatabase, getDb };