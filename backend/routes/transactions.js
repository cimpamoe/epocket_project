const express = require('express');
const router = express.Router();
const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

// Process transaction
router.post('/', (req, res) => {
  const db = getDb();
  const { student_id, vendor_id, amount, category, photo_verified } = req.body;
  const transaction_id = `TXN${uuidv4().replace(/-/g, '').substring(0, 12)}`;

  // Check student balance and limits
  db.get(
    `SELECT s.balance, pc.daily_canteen_limit, pc.single_transaction_limit,
            (SELECT COALESCE(SUM(amount), 0) FROM transactions 
             WHERE student_id = ? AND date(created_at) = date('now') AND category = 'canteen') as daily_spent
     FROM students s
     LEFT JOIN parent_controls pc ON s.student_id = pc.student_id
     WHERE s.student_id = ? AND s.is_active = 1`,
    [student_id, student_id],
    (err, student) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (!student) {
        return res.status(404).json({ error: 'Student not found' });
      }

      // Validation checks
      if (!photo_verified) {
        return res.status(400).json({ error: 'Photo verification required' });
      }
      if (student.balance < amount) {
        return res.status(400).json({ error: 'Insufficient funds' });
      }
      if (amount > student.single_transaction_limit) {
        return res.status(400).json({ error: 'Transaction exceeds single transaction limit' });
      }
      if (category === 'canteen' && (student.daily_spent + amount) > student.daily_canteen_limit) {
        return res.status(400).json({ error: 'Daily canteen limit exceeded' });
      }

      // Process transaction
      db.serialize(() => {
        // Deduct from student balance
        db.run(
          `UPDATE students SET balance = balance - ? WHERE student_id = ?`,
          [amount, student_id]
        );

        // Record transaction
        db.run(
          `INSERT INTO transactions (transaction_id, student_id, vendor_id, amount, category, photo_verified)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [transaction_id, student_id, vendor_id, amount, category, photo_verified ? 1 : 0]
        );

        // Get parent phone for SMS (simulated)
        db.get(
          `SELECT parent_phone FROM students WHERE student_id = ?`,
          [student_id],
          (err, row) => {
            if (row && row.parent_phone) {
              // Simulate SMS alert
              console.log(`SMS Alert to ${row.parent_phone}: Transaction of ${amount} UGX at vendor ${vendor_id}`);
            }
          }
        );

        res.json({
          message: 'Transaction completed successfully',
          transaction_id: transaction_id,
          new_balance: student.balance - amount
        });
      });
    }
  );
});

// Get student transaction history
router.get('/student/:studentId', (req, res) => {
  const db = getDb();
  const { studentId } = req.params;

  db.all(
    `SELECT t.*, v.name as vendor_name 
     FROM transactions t 
     JOIN vendors v ON t.vendor_id = v.vendor_id 
     WHERE t.student_id = ? 
     ORDER BY t.created_at DESC 
     LIMIT 50`,
    [studentId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

module.exports = router;