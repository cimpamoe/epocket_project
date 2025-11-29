// Simple authentication without JWT dependencies
const users = {
  'vendor': { password: 'vendor123', role: 'vendor', name: 'Vendor User', phone: '+256000000000' },
  'admin': { password: 'admin123', role: 'admin', name: 'Administrator', phone: '+256000000001' },
  // Parent accounts will be created dynamically when students are added
};

// Simple token storage
const activeSessions = {};

// Generate simple token
const generateToken = () => {
  return 'token_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

// Function to create parent account
const createParentAccount = (parentPhone, studentName) => {
  const username = `parent_${parentPhone.replace('+', '')}`;
  const password = 'parent123'; // Default password
  const name = `Parent of ${studentName}`;
  
  if (!users[username]) {
    users[username] = {
      password: password,
      role: 'parent',
      name: name,
      phone: parentPhone
    };
    console.log(`✅ Created parent account: ${username} for student ${studentName} (Phone: ${parentPhone})`);
  }
  
  return username;
};

// Function to get parent username from phone
const getParentUsername = (parentPhone) => {
  return `parent_${parentPhone.replace('+', '')}`;
};

// Login function
const login = (username, password) => {
  const user = users[username];
  if (user && user.password === password) {
    const token = generateToken();
    activeSessions[token] = {
      username,
      role: user.role,
      name: user.name,
      phone: user.phone, // Make sure phone is stored
      expires: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
    };
    
    console.log(`🔐 Login successful for: ${username}`);
    console.log(`📞 User phone stored as: ${user.phone}`);
    
    return { 
      success: true, 
      token, 
      user: { 
        username, 
        role: user.role, 
        name: user.name,
        phone: user.phone 
      } 
    };
  }
  
  console.log(`❌ Login failed for: ${username}`);
  return { success: false, message: 'Invalid credentials' };
};

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const session = activeSessions[token];
  
  if (!session) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }

  // Check if token expired
  if (Date.now() > session.expires) {
    delete activeSessions[token];
    return res.status(403).json({ error: 'Token expired' });
  }

  req.user = session;
  console.log(`🔍 Authenticated user:`, req.user);
  next();
};

// Role-based authorization middleware
const requireRole = (role) => {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: `Requires ${role} role` });
    }
    next();
  };
};

// Get all parent accounts (for admin)
const getParentAccounts = () => {
  const parentAccounts = Object.entries(users)
    .filter(([username, user]) => user.role === 'parent')
    .map(([username, user]) => ({
      username,
      name: user.name,
      phone: user.phone
    }));
  
  console.log(`📋 Current parent accounts:`, parentAccounts);
  return parentAccounts;
};

// Clean up expired tokens
setInterval(() => {
  const now = Date.now();
  Object.keys(activeSessions).forEach(token => {
    if (now > activeSessions[token].expires) {
      delete activeSessions[token];
    }
  });
}, 60 * 60 * 1000);

module.exports = {
  login,
  authenticateToken,
  requireRole,
  createParentAccount,
  getParentUsername,
  getParentAccounts
};