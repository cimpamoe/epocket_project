const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { initializeDatabase } = require('./database');

// Import all route files
const studentRoutes = require('./routes/students');
const transactionRoutes = require('./routes/transactions');
const vendorRoutes = require('./routes/vendors');
const parentRoutes = require('./routes/parents');
const adminRoutes = require('./routes/admin');
const authRoutes = require('./routes/auth'); // Add this

// Import auth middleware
const { authenticateToken, requireRole } = require('./middleware/auth'); // Add this

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Public routes (no authentication required)
app.use('/api/auth', authRoutes);

// Health check (public)
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'Server is running', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    features: [
      'Student Management',
      'Transaction Processing', 
      'Vendor System',
      'Parent Portal',
      'Admin Dashboard',
      'Authentication System'
    ]
  });
});

// Protected routes (authentication required)
app.use('/api/students', authenticateToken, studentRoutes);
app.use('/api/transactions', authenticateToken, transactionRoutes);
app.use('/api/vendors', authenticateToken, vendorRoutes);
app.use('/api/parents', authenticateToken, parentRoutes);
app.use('/api/admin', authenticateToken, requireRole('admin'), adminRoutes); // Admin only

// Test route for all students (protected)
app.get('/api/test-students', authenticateToken, (req, res) => {
  const db = require('./database').getDb();
  
  db.all('SELECT student_id, name, balance FROM students WHERE is_active = 1', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({
      total_students: rows.length,
      students: rows,
      requested_by: req.user.username
    });
  });
});

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    available_routes: {
      auth: '/api/auth',
      students: '/api/students',
      transactions: '/api/transactions', 
      vendors: '/api/vendors',
      parents: '/api/parents',
      admin: '/api/admin',
      health: '/api/health'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong!'
  });
});

// Initialize database and start server
initializeDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ ePocket Money System server running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
    console.log('\n🔐 AUTHENTICATION SYSTEM ACTIVATED');
    console.log('   Default Users:');
    console.log('   - Vendor: vendor / vendor123');
    console.log('   - Admin: admin / admin123');
    console.log('   - Parent: parent / parent123');
    console.log('\n🎯 Available API Endpoints:');
    console.log('   POST /api/auth/login - User login');
    console.log('   GET  /api/auth/verify - Verify token');
    console.log('   GET  /api/health - Server status');
    console.log('\n🚀 Frontend should be running on http://localhost:3000');
  });
}).catch(err => {
  console.error('❌ Failed to initialize database:', err);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server gracefully...');
  process.exit(0);
});