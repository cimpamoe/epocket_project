const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { createParentAccount } = require('./middleware/auth');

const dbPath = path.join(__dirname, 'epocket.db');
const db = new sqlite3.Database(dbPath);

console.log('🚀 Loading enhanced sample data with auto parent accounts...');

// Clear existing data and create fresh tables
db.serialize(() => {
  // Drop and recreate tables for clean start
  db.run(`DROP TABLE IF EXISTS transactions`);
  db.run(`DROP TABLE IF EXISTS parent_controls`);
  db.run(`DROP TABLE IF EXISTS vendors`);
  db.run(`DROP TABLE IF EXISTS students`);

  // Recreate tables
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

  db.run(`CREATE TABLE IF NOT EXISTS vendors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    vendor_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT CHECK(type IN ('canteen', 'bookstore', 'library', 'events')),
    location TEXT,
    is_active BOOLEAN DEFAULT 1
  )`);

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

  console.log('✅ Tables created successfully');

  // Add multiple students with different parents
  const students = [
    ['SCH240015', 'Alex Kamoga', 'https://i.pravatar.cc/150?img=1', 15000, '+256712345678'],
    ['SCH240016', 'Sarah Nalwoga', 'https://i.pravatar.cc/150?img=2', 20000, '+256712345678'],
    ['SCH240017', 'David Omondi', 'https://i.pravatar.cc/150?img=3', 12000, '+256712345679'],
    ['SCH240018', 'Grace Auma', 'https://i.pravatar.cc/150?img=4', 18000, '+256712345679'],
    ['SCH240019', 'Michael Ssebagala', 'https://i.pravatar.cc/150?img=5', 8000, '+256712345680'],
    ['SCH240020', 'Precious Nakato', 'https://i.pravatar.cc/150?img=6', 25000, '+256712345680']
  ];

  students.forEach((student, index) => {
    db.run(`INSERT INTO students (student_id, name, photo_url, balance, parent_phone) VALUES (?, ?, ?, ?, ?)`, 
      student, 
      function(err) {
        if (err) {
          console.error('Error inserting student:', err);
        } else {
          // Create parent account for this student
          const [student_id, name, , , parent_phone] = student;
          createParentAccount(parent_phone, name);
          
          if (index === students.length - 1) {
            console.log(`✅ ${students.length} students added with auto parent accounts`);
          }
        }
      }
    );
  });

  // Add multiple vendors
  const vendors = [
    ['VENDOR001', 'Main School Canteen', 'canteen', 'Main Building'],
    ['VENDOR002', 'School Bookstore', 'bookstore', 'Library Building'],
    ['VENDOR003', 'Printing Services', 'library', 'Computer Lab'],
    ['VENDOR004', 'Sports Event Tickets', 'events', 'Sports Ground'],
    ['VENDOR005', 'Snack Corner', 'canteen', 'Block B'],
    ['VENDOR006', 'Stationery Shop', 'bookstore', 'Admin Block']
  ];

  vendors.forEach((vendor, index) => {
    db.run(`INSERT INTO vendors (vendor_id, name, type, location) VALUES (?, ?, ?, ?)`, 
      vendor,
      function(err) {
        if (err) {
          console.error('Error inserting vendor:', err);
        } else if (index === vendors.length - 1) {
          console.log(`✅ ${vendors.length} vendors added`);
        }
      }
    );
  });

  // Add parent controls for all students
  students.forEach((student, index) => {
    const [student_id, , , , parent_phone] = student;
    db.run(`INSERT INTO parent_controls (student_id, parent_phone) VALUES (?, ?)`, 
      [student_id, parent_phone],
      function(err) {
        if (err) {
          console.error('Error inserting parent control:', err);
        } else if (index === students.length - 1) {
          console.log(`✅ Parent controls added for ${students.length} students`);
        }
      }
    );
  });

  // Add sample transactions for different students (more transactions for testing)
  const transactions = [
    ['TXN' + Date.now() + '01', 'SCH240015', 'VENDOR001', 5000, 'canteen'],
    ['TXN' + Date.now() + '02', 'SCH240015', 'VENDOR002', 3000, 'bookstore'],
    ['TXN' + Date.now() + '03', 'SCH240015', 'VENDOR005', 2000, 'canteen'],
    ['TXN' + Date.now() + '04', 'SCH240016', 'VENDOR001', 4000, 'canteen'],
    ['TXN' + Date.now() + '05', 'SCH240016', 'VENDOR003', 1500, 'library'],
    ['TXN' + Date.now() + '06', 'SCH240017', 'VENDOR003', 1500, 'library'],
    ['TXN' + Date.now() + '07', 'SCH240017', 'VENDOR002', 3500, 'bookstore'],
    ['TXN' + Date.now() + '08', 'SCH240018', 'VENDOR004', 2000, 'events'],
    ['TXN' + Date.now() + '09', 'SCH240018', 'VENDOR001', 2500, 'canteen'],
    ['TXN' + Date.now() + '10', 'SCH240019', 'VENDOR001', 3500, 'canteen'],
    ['TXN' + Date.now() + '11', 'SCH240019', 'VENDOR006', 1800, 'bookstore'],
    ['TXN' + Date.now() + '12', 'SCH240020', 'VENDOR002', 4500, 'bookstore'],
    ['TXN' + Date.now() + '13', 'SCH240020', 'VENDOR004', 3000, 'events']
  ];

  transactions.forEach((transaction, index) => {
    db.run(`INSERT INTO transactions (transaction_id, student_id, vendor_id, amount, category, photo_verified) VALUES (?, ?, ?, ?, ?, ?)`, 
      [...transaction, 1],
      function(err) {
        if (err) {
          console.error('Error inserting transaction:', err);
        } else if (index === transactions.length - 1) {
          console.log(`✅ ${transactions.length} sample transactions added`);
          
          // Final summary
          setTimeout(() => {
            console.log('\n🎉 AUTO PARENT ACCOUNT SYSTEM LOADED SUCCESSFULLY!');
            console.log('=========================================');
            console.log('📊 Students: 6');
            console.log('🏪 Vendors: 6');
            console.log('💳 Transactions: 13');
            console.log('👨‍👩‍👧‍👦 Parent Accounts Created: 3');
            console.log('\n🔐 Auto-Generated Parent Login Credentials:');
            console.log('   parent_256712345678 / parent123 - Parents of Alex & Sarah');
            console.log('   parent_256712345679 / parent123 - Parents of David & Grace');
            console.log('   parent_256712345680 / parent123 - Parents of Michael & Precious');
            console.log('\n🚀 Parents can now see ALL transactions for their children!');
            
            db.close();
          }, 500);
        }
      }
    );
  });
});