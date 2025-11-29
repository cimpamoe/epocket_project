const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { createParentAccount, getParentAccounts } = require('../middleware/auth');

// School administrator routes
router.get('/dashboard', (req, res) => {
  const db = getDb();

  const dashboardData = {};

  db.serialize(() => {
    // Total students
    db.get('SELECT COUNT(*) as total FROM students WHERE is_active = 1', (err, row) => {
      if (!err) dashboardData.totalStudents = row.total;
    });

    // Total vendors
    db.get('SELECT COUNT(*) as total FROM vendors WHERE is_active = 1', (err, row) => {
      if (!err) dashboardData.totalVendors = row.total;
    });

    // Today's transactions
    db.get(`SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as volume 
            FROM transactions WHERE DATE(created_at) = DATE('now')`, (err, row) => {
      if (!err) {
        dashboardData.todayTransactions = row.count;
        dashboardData.todayVolume = row.volume;
      }
    });

    // Recent transactions
    db.all(`SELECT t.*, s.name as student_name, v.name as vendor_name
            FROM transactions t
            JOIN students s ON t.student_id = s.student_id
            JOIN vendors v ON t.vendor_id = v.vendor_id
            ORDER BY t.created_at DESC LIMIT 10`, (err, rows) => {
      if (!err) dashboardData.recentTransactions = rows;
      
      // Get parent accounts
      dashboardData.parentAccounts = getParentAccounts();
      
      // Send response after all queries complete
      setTimeout(() => {
        res.json(dashboardData);
      }, 100);
    });
  });
});

// Add new student and create parent account
router.post('/students', (req, res) => {
  const db = getDb();
  const { student_id, name, photo_url, parent_phone, initial_balance = 0 } = req.body;

  // Validate required fields
  if (!student_id || !name || !parent_phone) {
    return res.status(400).json({ error: 'Student ID, name, and parent phone are required' });
  }

  db.run(
    `INSERT INTO students (student_id, name, photo_url, parent_phone, balance) 
     VALUES (?, ?, ?, ?, ?)`,
    [student_id, name, photo_url, parent_phone, initial_balance],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      // Create parent controls
      db.run(
        `INSERT INTO parent_controls (student_id, parent_phone) VALUES (?, ?)`,
        [student_id, parent_phone],
        function(err) {
          if (err) {
            console.error('Error creating parent controls:', err);
          }
        }
      );

      // Create parent account automatically
      const parentUsername = createParentAccount(parent_phone, name);

      res.json({
        message: 'Student created successfully and parent account generated',
        student_id: student_id,
        parent_account: {
          username: parentUsername,
          password: 'parent123',
          phone: parent_phone
        }
      });
    }
  );
});

// Get all parent accounts
router.get('/parent-accounts', (req, res) => {
  const parentAccounts = getParentAccounts();
  res.json(parentAccounts);
});

module.exports = router;