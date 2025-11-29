const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

// Get student by ID
router.get('/:studentId', (req, res) => {
  const db = getDb();
  const { studentId } = req.params;

  console.log(`🔍 Looking up student: ${studentId}`);

  db.get(
    `SELECT s.*, pc.daily_canteen_limit, pc.weekly_bookstore_limit, pc.single_transaction_limit 
     FROM students s 
     LEFT JOIN parent_controls pc ON s.student_id = pc.student_id 
     WHERE s.student_id = ? AND s.is_active = 1`,
    [studentId],
    (err, row) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: err.message });
      }
      if (!row) {
        console.log(`❌ Student not found: ${studentId}`);
        return res.status(404).json({ error: 'Student not found' });
      }
      console.log(`✅ Student found: ${row.name}`);
      res.json(row);
    }
  );
});

// Create new student
router.post('/', (req, res) => {
  const db = getDb();
  const { student_id, name, photo_url, parent_phone, initial_balance = 0 } = req.body;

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
        [student_id, parent_phone]
      );

      res.json({
        message: 'Student created successfully',
        student_id: student_id
      });
    }
  );
});

// Update student balance (top-up)
router.patch('/:studentId/balance', (req, res) => {
  const db = getDb();
  const { studentId } = req.params;
  const { amount } = req.body;

  db.run(
    `UPDATE students SET balance = balance + ? WHERE student_id = ?`,
    [amount, studentId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Get updated balance
      db.get(
        'SELECT balance FROM students WHERE student_id = ?',
        [studentId],
        (err, row) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          res.json({ 
            message: 'Balance updated successfully',
            new_balance: row.balance
          });
        }
      );
    }
  );
});

module.exports = router;