const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

// Get all vendors
router.get('/', (req, res) => {
  const db = getDb();
  
  db.all(
    'SELECT * FROM vendors WHERE is_active = 1',
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

// Create vendor
router.post('/', (req, res) => {
  const db = getDb();
  const { vendor_id, name, type, location } = req.body;

  db.run(
    `INSERT INTO vendors (vendor_id, name, type, location) 
     VALUES (?, ?, ?, ?)`,
    [vendor_id, name, type, location],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({
        message: 'Vendor created successfully',
        vendor_id: vendor_id
      });
    }
  );
});

// Get vendor transactions
router.get('/:vendorId/transactions', (req, res) => {
  const db = getDb();
  const { vendorId } = req.params;

  db.all(
    `SELECT t.*, s.name as student_name 
     FROM transactions t 
     JOIN students s ON t.student_id = s.student_id 
     WHERE t.vendor_id = ? 
     ORDER BY t.created_at DESC`,
    [vendorId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

module.exports = router;