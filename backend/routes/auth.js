const express = require('express');
const router = express.Router();
const { login, authenticateToken } = require('../middleware/auth');

// Login endpoint
router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const result = login(username, password);
  
  if (result.success) {
    res.json({
      message: 'Login successful',
      token: result.token,
      user: result.user
    });
  } else {
    res.status(401).json({ error: result.message });
  }
});

// Verify token endpoint
router.get('/verify', authenticateToken, (req, res) => {
  res.json({
    valid: true,
    user: req.user
  });
});

// Logout endpoint (client-side token removal)
router.post('/logout', authenticateToken, (req, res) => {
  res.json({ message: 'Logout successful' });
});

module.exports = router;