import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Login from './components/Login';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

// Simple inline components - no external files needed
const VendorTerminal = ({ user }) => {
  const [studentId, setStudentId] = useState('');
  const [studentInfo, setStudentInfo] = useState(null);
  const [transactionAmount, setTransactionAmount] = useState('');
  const [transactionCategory, setTransactionCategory] = useState('canteen');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Get auth token
  const getAuthToken = () => localStorage.getItem('epocket_token');

  const lookupStudent = async () => {
    if (!studentId.trim()) {
      setMessage('❌ Please enter Student ID');
      return;
    }

    setIsLoading(true);
    setMessage('');
    try {
      const response = await axios.get(`${API_BASE}/students/${studentId.trim().toUpperCase()}`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setStudentInfo(response.data);
      setMessage('✅ Student verified successfully!');
    } catch (error) {
      setStudentInfo(null);
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage('❌ Student not found or inactive');
      }
    }
    setIsLoading(false);
  };

  const processTransaction = async () => {
    if (!studentInfo || !transactionAmount) {
      setMessage('❌ Please complete all fields');
      return;
    }

    const amount = parseFloat(transactionAmount);
    if (isNaN(amount) || amount <= 0) {
      setMessage('❌ Please enter a valid amount');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${API_BASE}/transactions`, {
        student_id: studentId,
        vendor_id: 'VENDOR001',
        amount: amount,
        category: transactionCategory,
        photo_verified: true
      }, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });

      setMessage(`✅ ${response.data.message} New balance: ${response.data.new_balance} UGX`);
      setTransactionAmount('');
      
      // Refresh student info
      const studentResponse = await axios.get(`${API_BASE}/students/${studentId}`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setStudentInfo(studentResponse.data);
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        const errorMessage = error.response?.data?.error || 'Transaction failed';
        setMessage(`❌ ${errorMessage}`);
      }
    }
    setIsLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('epocket_token');
    localStorage.removeItem('epocket_user');
    window.location.reload();
  };

  return (
    <div className="vendor-terminal">
      <div className="user-header">
        <h2>🏪 Vendor Terminal</h2>
        <div className="user-info">
          <span>Welcome, {user?.name}</span>
          <button onClick={handleLogout} className="logout-btn">🚪 Logout</button>
        </div>
      </div>
      
      <div className="input-card">
        <div className="input-group">
          <label>🎓 Student ID:</label>
          <input
            type="text"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value.toUpperCase())}
            placeholder="Enter Student ID (e.g., SCH240015)"
            className="student-input"
          />
          <div className="button-group">
            <button onClick={lookupStudent} disabled={isLoading} className="lookup-btn">
              {isLoading ? '🔍 Searching...' : '🔍 Lookup Student'}
            </button>
            <button onClick={() => { setStudentId(''); setStudentInfo(null); setMessage(''); }} className="clear-btn">
              🗑️ Clear
            </button>
          </div>
        </div>
      </div>

      {studentInfo && (
        <div className="student-info-card">
          <div className="student-header">
            <h3>✅ Student Verified</h3>
            <div className="student-badge">ACTIVE</div>
          </div>
          <div className="student-details">
            <div className="detail-item">
              <span className="label">👤 Name:</span>
              <span className="value">{studentInfo.name}</span>
            </div>
            <div className="detail-item">
              <span className="label">💰 Balance:</span>
              <span className="value balance">{studentInfo.balance} UGX</span>
            </div>
            <div className="detail-item">
              <span className="label">📊 Daily Limit:</span>
              <span className="value">{studentInfo.daily_canteen_limit} UGX</span>
            </div>
          </div>
          
          <div className="transaction-section">
            <h4>💳 Process Transaction</h4>
            <div className="transaction-form">
              <div className="form-row">
                <div className="input-group">
                  <label>💵 Amount (UGX):</label>
                  <input
                    type="number"
                    value={transactionAmount}
                    onChange={(e) => setTransactionAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="amount-input"
                  />
                </div>

                <div className="input-group">
                  <label>📂 Category:</label>
                  <select 
                    value={transactionCategory}
                    onChange={(e) => setTransactionCategory(e.target.value)}
                    className="category-select"
                  >
                    <option value="canteen">🍽️ Canteen/Food</option>
                    <option value="bookstore">📚 Bookstore/Supplies</option>
                    <option value="library">🏛️ Library/Printing</option>
                    <option value="events">🎫 Event Tickets</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={processTransaction} 
                disabled={isLoading}
                className="charge-btn"
              >
                {isLoading ? '⏳ Processing...' : '✅ CHARGE ACCOUNT'}
              </button>
            </div>
          </div>
        </div>
      )}

      {message && (
        <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
    </div>
  );
};

const AdminPanel = ({ user }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [newStudent, setNewStudent] = useState({
    student_id: '',
    name: '',
    parent_phone: '',
    initial_balance: 0
  });
  const [message, setMessage] = useState('');

  const getAuthToken = () => localStorage.getItem('epocket_token');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/dashboard`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setDashboardData(response.data);
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage('❌ Failed to load dashboard data');
      }
    }
  };

  const addStudent = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/admin/students`, newStudent, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setMessage('✅ Student added successfully!');
      setNewStudent({ student_id: '', name: '', parent_phone: '', initial_balance: 0 });
      loadDashboard();
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage('❌ Failed to add student');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('epocket_token');
    localStorage.removeItem('epocket_user');
    window.location.reload();
  };

  if (!dashboardData) {
    return <div className="loading">Loading admin dashboard...</div>;
  }

  return (
    <div className="admin-panel">
      <div className="user-header">
        <h2>👨‍💼 Administrator Panel</h2>
        <div className="user-info">
          <span>Welcome, {user?.name}</span>
          <button onClick={handleLogout} className="logout-btn">🚪 Logout</button>
        </div>
      </div>
      
      <div className="dashboard-cards">
        <div className="stat-card">
          <h3>📊 System Overview</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{dashboardData.totalStudents}</span>
              <span className="stat-label">Total Students</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{dashboardData.totalVendors}</span>
              <span className="stat-label">Active Vendors</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{dashboardData.todayTransactions}</span>
              <span className="stat-label">Today's Transactions</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{dashboardData.todayVolume} UGX</span>
              <span className="stat-label">Today's Volume</span>
            </div>
          </div>
        </div>

        <div className="action-card">
          <h3>➕ Add New Student</h3>
          <form onSubmit={addStudent} className="student-form">
            <div className="form-group">
              <label>Student ID:</label>
              <input
                type="text"
                value={newStudent.student_id}
                onChange={(e) => setNewStudent({...newStudent, student_id: e.target.value.toUpperCase()})}
                placeholder="SCH240015"
                required
              />
            </div>
            <div className="form-group">
              <label>Full Name:</label>
              <input
                type="text"
                value={newStudent.name}
                onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
                placeholder="Alex Kamoga"
                required
              />
            </div>
            <div className="form-group">
              <label>Parent Phone:</label>
              <input
                type="text"
                value={newStudent.parent_phone}
                onChange={(e) => setNewStudent({...newStudent, parent_phone: e.target.value})}
                placeholder="+256712345678"
                required
              />
            </div>
            <div className="form-group">
              <label>Initial Balance (UGX):</label>
              <input
                type="number"
                value={newStudent.initial_balance}
                onChange={(e) => setNewStudent({...newStudent, initial_balance: parseFloat(e.target.value)})}
                placeholder="0"
              />
            </div>
            <button type="submit" className="submit-btn">Add Student</button>
          </form>
        </div>
      </div>

      {message && (
        <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
    </div>
  );
};

const ParentPortal = ({ user }) => {
  const [parentPhone] = useState('+256712345678');
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [limits, setLimits] = useState({});
  const [message, setMessage] = useState('');

  const getAuthToken = () => localStorage.getItem('epocket_token');

  useEffect(() => {
    loadStudentData();
  }, [parentPhone]);

  const loadStudentData = async () => {
    try {
      const response = await axios.get(`${API_BASE}/parents/${parentPhone}/students`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setStudents(response.data);
      if (response.data.length > 0 && !selectedStudent) {
        setSelectedStudent(response.data[0]);
        loadStudentTransactions(response.data[0].student_id);
        setLimits({
          daily_canteen_limit: response.data[0].daily_canteen_limit,
          weekly_bookstore_limit: response.data[0].weekly_bookstore_limit,
          single_transaction_limit: 15000
        });
      }
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage('❌ Failed to load student data');
      }
    }
  };

  const loadStudentTransactions = async (studentId) => {
    try {
      const response = await axios.get(`${API_BASE}/parents/${studentId}/transactions?days=7`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setTransactions(response.data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const updateLimits = async (studentId) => {
    try {
      await axios.put(`${API_BASE}/parents/${studentId}/limits`, limits, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      setMessage('✅ Spending limits updated successfully!');
      loadStudentData();
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage('❌ Failed to update limits');
      }
    }
  };

  const handleStudentSelect = (student) => {
    setSelectedStudent(student);
    loadStudentTransactions(student.student_id);
    setLimits({
      daily_canteen_limit: student.daily_canteen_limit,
      weekly_bookstore_limit: student.weekly_bookstore_limit,
      single_transaction_limit: 15000
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('epocket_token');
    localStorage.removeItem('epocket_user');
    window.location.reload();
  };

  return (
    <div className="parent-panel">
      <div className="user-header">
        <h2>👨‍👩‍👧‍👦 Parent Portal</h2>
        <div className="user-info">
          <span>Welcome, {user?.name}</span>
          <button onClick={handleLogout} className="logout-btn">🚪 Logout</button>
        </div>
      </div>
      
      <div className="parent-dashboard">
        <div className="student-selector">
          <h3>Select Student</h3>
          <div className="student-cards">
            {students.map(student => (
              <div 
                key={student.student_id}
                className={`student-card ${selectedStudent?.student_id === student.student_id ? 'selected' : ''}`}
                onClick={() => handleStudentSelect(student)}
              >
                <div className="student-avatar">👤</div>
                <div className="student-info">
                  <div className="student-name">{student.name}</div>
                  <div className="student-id">{student.student_id}</div>
                  <div className="student-balance">{student.balance} UGX</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedStudent && (
          <div className="student-details">
            <div className="detail-section">
              <h3>💰 Spending Controls</h3>
              <div className="limits-form">
                <div className="limit-group">
                  <label>Daily Canteen Limit (UGX):</label>
                  <input
                    type="number"
                    value={limits.daily_canteen_limit}
                    onChange={(e) => setLimits({...limits, daily_canteen_limit: e.target.value})}
                  />
                </div>
                <div className="limit-group">
                  <label>Weekly Bookstore Limit (UGX):</label>
                  <input
                    type="number"
                    value={limits.weekly_bookstore_limit}
                    onChange={(e) => setLimits({...limits, weekly_bookstore_limit: e.target.value})}
                  />
                </div>
                <div className="limit-group">
                  <label>Single Transaction Limit (UGX):</label>
                  <input
                    type="number"
                    value={limits.single_transaction_limit}
                    onChange={(e) => setLimits({...limits, single_transaction_limit: e.target.value})}
                  />
                </div>
                <button 
                  onClick={() => updateLimits(selectedStudent.student_id)}
                  className="save-btn"
                >
                  💾 Save Limits
                </button>
              </div>
            </div>

            <div className="detail-section">
              <h3>📋 Recent Transactions (Last 7 Days)</h3>
              <div className="transactions-list">
                {transactions.length > 0 ? (
                  transactions.map(txn => (
                    <div key={txn.id} className="transaction-item">
                      <div className="txn-main">
                        <span className="txn-vendor">{txn.vendor_name}</span>
                        <span className="txn-amount">-{txn.amount} UGX</span>
                      </div>
                      <div className="txn-details">
                        <span className="txn-category">{txn.category}</span>
                        <span className="txn-date">
                          {new Date(txn.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="no-transactions">No transactions in the last 7 days</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {message && (
        <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}
    </div>
  );
};

function App() {
  const [currentView, setCurrentView] = useState('vendor');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // Check if user is already logged in
  useEffect(() => {
    const token = localStorage.getItem('epocket_token');
    const userData = localStorage.getItem('epocket_user');
    
    if (token && userData) {
      setUser(JSON.parse(userData));
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    setIsAuthenticated(true);
    
    // Set default view based on user role
    if (userData.role === 'admin') {
      setCurrentView('admin');
    } else if (userData.role === 'parent') {
      setCurrentView('parent');
    } else {
      setCurrentView('vendor');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('epocket_token');
    localStorage.removeItem('epocket_user');
    setUser(null);
    setIsAuthenticated(false);
    setCurrentView('vendor');
  };

  const renderView = () => {
    if (!isAuthenticated) {
      return <Login onLogin={handleLogin} />;
    }

    // Role-based access control
    if (user.role === 'admin' && currentView !== 'admin') {
      setCurrentView('admin');
    } else if (user.role === 'parent' && currentView !== 'parent') {
      setCurrentView('parent');
    } else if (user.role === 'vendor' && currentView !== 'vendor') {
      setCurrentView('vendor');
    }

    switch (currentView) {
      case 'vendor':
        return <VendorTerminal user={user} />;
      case 'admin':
        return user.role === 'admin' ? <AdminPanel user={user} /> : <div>Access Denied</div>;
      case 'parent':
        return user.role === 'parent' ? <ParentPortal user={user} /> : <div>Access Denied</div>;
      default:
        return <VendorTerminal user={user} />;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="App">
        {renderView()}
      </div>
    );
  }

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>💰 ePocket Money System</h1>
          <p>Digital Wallet for Ugandan Schools</p>
        </div>
        <nav className="nav-tabs">
          {user.role === 'vendor' && (
            <button 
              className={`tab-button ${currentView === 'vendor' ? 'active' : ''}`}
              onClick={() => setCurrentView('vendor')}
            >
              🏪 Vendor Terminal
            </button>
          )}
          {user.role === 'admin' && (
            <button 
              className={`tab-button ${currentView === 'admin' ? 'active' : ''}`}
              onClick={() => setCurrentView('admin')}
            >
              👨‍💼 Admin Panel
            </button>
          )}
          {user.role === 'parent' && (
            <button 
              className={`tab-button ${currentView === 'parent' ? 'active' : ''}`}
              onClick={() => setCurrentView('parent')}
            >
              👨‍👩‍👧‍👦 Parent Portal
            </button>
          )}
          <button onClick={handleLogout} className="logout-btn">
            🚪 Logout ({user.name})
          </button>
        </nav>
      </header>

      <main className="app-main">
        {renderView()}
      </main>

      <footer className="app-footer">
        <p>ePocket Money System © 2025 - Secure Digital Wallet Platform</p>
      </footer>
    </div>
  );
}

export default App;