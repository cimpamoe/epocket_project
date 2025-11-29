const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'epocket.db');
const db = new sqlite3.Database(dbPath);

console.log('🔍 TESTING PARENT-STUDENT DATA RELATIONSHIPS\n');

// Test 1: Check all students and their parents
console.log('1. ALL STUDENTS AND THEIR PARENTS:');
db.all(`SELECT student_id, name, parent_phone FROM students ORDER BY parent_phone`, (err, rows) => {
  if (err) {
    console.error('Error:', err);
    return;
  }
  
  rows.forEach(row => {
    console.log(`   ${row.student_id}: ${row.name} → Parent: ${row.parent_phone}`);
  });

  // Test 2: Check transactions per student
  console.log('\n2. TRANSACTIONS PER STUDENT:');
  db.all(`
    SELECT s.student_id, s.name, s.parent_phone, COUNT(t.id) as transaction_count
    FROM students s
    LEFT JOIN transactions t ON s.student_id = t.student_id
    GROUP BY s.student_id
    ORDER BY s.parent_phone
  `, (err, rows) => {
    if (err) {
      console.error('Error:', err);
      return;
    }
    
    rows.forEach(row => {
      console.log(`   ${row.student_id}: ${row.name} (Parent: ${row.parent_phone}) → ${row.transaction_count} transactions`);
    });

    // Test 3: Show sample transactions
    console.log('\n3. SAMPLE TRANSACTIONS (first 5):');
    db.all(`
      SELECT t.id, t.student_id, s.name, t.amount, t.category, v.name as vendor, t.created_at
      FROM transactions t
      JOIN students s ON t.student_id = s.student_id
      JOIN vendors v ON t.vendor_id = v.vendor_id
      ORDER BY t.created_at DESC
      LIMIT 5
    `, (err, rows) => {
      if (err) {
        console.error('Error:', err);
        return;
      }
      
      rows.forEach(row => {
        console.log(`   ${row.student_id} (${row.name}): ${row.amount} UGX at ${row.vendor} - ${row.created_at}`);
      });

      console.log('\n✅ DATA VERIFICATION COMPLETE');
      console.log('\n🔐 EXPECTED PARENT ACCOUNTS:');
      console.log('   parent_256712345678 → Should see SCH240015, SCH240016');
      console.log('   parent_256712345679 → Should see SCH240017, SCH240018');
      console.log('   parent_256712345680 → Should see SCH240019, SCH240020');
      
      db.close();
    });
  });
});