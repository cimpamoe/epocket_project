const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

// Get parent dashboard data
router.get('/:parentPhone/students', (req, res) => {
  const db = getDb();
  const { parentPhone } = req.params;

  console.log(`🔍 Fetching students for parent: ${parentPhone}`);
  console.log(`👤 Logged in user:`, req.user);

  db.all(
    `SELECT s.*, pc.daily_canteen_limit, pc.weekly_bookstore_limit,
            (SELECT COUNT(*) FROM transactions t WHERE t.student_id = s.student_id AND DATE(t.created_at) = DATE('now')) as today_transactions,
            (SELECT COALESCE(SUM(amount), 0) FROM transactions t WHERE t.student_id = s.student_id AND DATE(t.created_at) = DATE('now')) as today_spending
     FROM students s
     LEFT JOIN parent_controls pc ON s.student_id = pc.student_id
     WHERE s.parent_phone = ? AND s.is_active = 1`,
    [parentPhone],
    (err, rows) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({ error: err.message });
      }
      
      console.log(`✅ Found ${rows.length} students for parent ${parentPhone}:`);
      rows.forEach(student => {
        console.log(`   - ${student.student_id}: ${student.name}`);
      });
      
      res.json(rows);
    }
  );
});

// Update spending limits
router.put('/:studentId/limits', (req, res) => {
  const db = getDb();
  const { studentId } = req.params;
  const { daily_canteen_limit, weekly_bookstore_limit, single_transaction_limit } = req.body;

  console.log(`📝 Updating limits for student ${studentId}:`, req.body);

  db.run(
    `UPDATE parent_controls 
     SET daily_canteen_limit = ?, weekly_bookstore_limit = ?, single_transaction_limit = ?
     WHERE student_id = ?`,
    [daily_canteen_limit, weekly_bookstore_limit, single_transaction_limit, studentId],
    function(err) {
      if (err) {
        console.error('❌ Error updating limits:', err);
        return res.status(500).json({ error: err.message });
      }
      console.log(`✅ Limits updated for student ${studentId}`);
      res.json({ message: 'Spending limits updated successfully' });
    }
  );
});

// Get ALL student transactions for parent
router.get('/:studentId/transactions', (req, res) => {
  const db = getDb();
  const { studentId } = req.params;

  console.log(`🔍 Fetching transactions for student: ${studentId}`);
  console.log(`👤 Request made by user:`, req.user);

  // First verify the student belongs to the parent making the request
  db.get(
    `SELECT s.student_id, s.name, s.parent_phone FROM students s WHERE s.student_id = ?`,
    [studentId],
    (err, student) => {
      if (err) {
        console.error('❌ Database error:', err);
        return res.status(500).json({ error: err.message });
      }
      
      if (!student) {
        console.log(`❌ Student ${studentId} not found`);
        return res.status(404).json({ error: 'Student not found' });
      }

      console.log(`📞 Student ${studentId} belongs to parent: ${student.parent_phone}`);
      console.log(`📞 Logged in parent phone: ${req.user.phone}`);

      // Check if the student belongs to the logged-in parent
      if (student.parent_phone !== req.user.phone) {
        console.log(`❌ Access denied: Student belongs to ${student.parent_phone}, but user is ${req.user.phone}`);
        return res.status(403).json({ error: 'Access denied - student does not belong to this parent' });
      }

      // Get all transactions for this student
      db.all(
        `SELECT t.*, v.name as vendor_name, v.type as vendor_type
         FROM transactions t
         JOIN vendors v ON t.vendor_id = v.vendor_id
         WHERE t.student_id = ?
         ORDER BY t.created_at DESC`,
        [studentId],
        (err, rows) => {
          if (err) {
            console.error('❌ Error fetching transactions:', err);
            return res.status(500).json({ error: err.message });
          }
          
          console.log(`✅ Found ${rows.length} transactions for student ${studentId}`);
          res.json(rows);
        }
      );
    }
  );
});

// Get parent summary
router.get('/:parentPhone/summary', (req, res) => {
  const db = getDb();
  const { parentPhone } = req.params;

  console.log(`📊 Getting summary for parent: ${parentPhone}`);

  db.get(
    `SELECT 
      COUNT(*) as total_children,
      COALESCE(SUM(s.balance), 0) as total_balance,
      (SELECT COUNT(*) FROM transactions t 
       JOIN students s ON t.student_id = s.student_id 
       WHERE s.parent_phone = ? AND DATE(t.created_at) = DATE('now')) as today_transactions,
      (SELECT COALESCE(SUM(t.amount), 0) FROM transactions t 
       JOIN students s ON t.student_id = s.student_id 
       WHERE s.parent_phone = ? AND DATE(t.created_at) = DATE('now')) as today_spending
     FROM students s
     WHERE s.parent_phone = ? AND s.is_active = 1`,
    [parentPhone, parentPhone, parentPhone],
    (err, row) => {
      if (err) {
        console.error('❌ Error getting parent summary:', err);
        return res.status(500).json({ error: err.message });
      }
      
      console.log(`✅ Parent summary:`, row);
      res.json(row);
    }
  );
});

module.exports = router;