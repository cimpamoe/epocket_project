import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const ParentPortal = ({ user }) => {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [parentSummary, setParentSummary] = useState(null);
  const [limits, setLimits] = useState({});
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);

  // Get auth headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem('epocket_token');
    return {
      headers: { Authorization: `Bearer ${token}` }
    };
  };

  useEffect(() => {
    if (user && user.phone) {
      console.log('👤 Parent Portal loaded for user:', user);
      loadStudentData();
      loadParentSummary();
    }
  }, [user]);

  const loadStudentData = async () => {
    setLoading(true);
    try {
      console.log(`🔍 Loading students for parent: ${user.phone}`);
      const response = await axios.get(
        `${API_BASE}/parents/${user.phone}/students`,
        getAuthHeaders()
      );
      
      console.log(`✅ Loaded ${response.data.length} students:`, response.data);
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
      console.error('❌ Error loading student data:', error);
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage(`❌ Failed to load student data: ${error.response?.data?.error || error.message}`);
      }
    }
    setLoading(false);
  };

  const loadParentSummary = async () => {
    try {
      const response = await axios.get(
        `${API_BASE}/parents/${user.phone}/summary`,
        getAuthHeaders()
      );
      setParentSummary(response.data);
    } catch (error) {
      console.error('Error loading parent summary:', error);
    }
  };

  const loadStudentTransactions = async (studentId) => {
    setLoading(true);
    try {
      console.log(`🔍 Loading transactions for student: ${studentId}`);
      const response = await axios.get(
        `${API_BASE}/parents/${studentId}/transactions`,
        getAuthHeaders()
      );
      
      console.log(`✅ Loaded ${response.data.length} transactions:`, response.data);
      setTransactions(response.data);
    } catch (error) {
      console.error('❌ Error loading transactions:', error);
      if (error.response?.status === 403) {
        setMessage('❌ Access denied - you cannot view transactions for this student');
      } else {
        setMessage(`❌ Failed to load transactions: ${error.response?.data?.error || error.message}`);
      }
      setTransactions([]);
    }
    setLoading(false);
  };

  const updateLimits = async (studentId) => {
    try {
      await axios.put(
        `${API_BASE}/parents/${studentId}/limits`,
        limits,
        getAuthHeaders()
      );
      setMessage('✅ Spending limits updated successfully!');
      loadStudentData(); // Refresh data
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
    console.log(`🎯 Selected student: ${student.student_id} - ${student.name}`);
    setSelectedStudent(student);
    setActiveTab('transactions');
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

  const getTotalSpent = () => {
    return transactions.reduce((total, txn) => total + parseFloat(txn.amount), 0);
  };

  return (
    <div className="parent-panel">
      <div className="user-header">
        <h2>👨‍👩‍👧‍👦 Parent Portal - {user?.name}</h2>
        <div className="user-info">
          <span>Phone: {user?.phone}</span>
          <div className="debug-info" style={{fontSize: '0.8rem', color: '#8C7569'}}>
            Username: {user?.username}
          </div>
          <button onClick={handleLogout} className="logout-btn">🚪 Logout</button>
        </div>
      </div>

      {/* Debug Info */}
      <div style={{background: '#FFF5F2', padding: '0.5rem', borderRadius: '5px', marginBottom: '1rem', fontSize: '0.9rem'}}>
        <strong>Debug Info:</strong> Logged in as {user?.username} (Phone: {user?.phone}) - {students.length} children found
      </div>

      {/* Parent Overview */}
      {parentSummary && activeTab === 'overview' && (
        <div className="overview-section">
          <h3>📊 Family Overview</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{parentSummary.total_children}</div>
              <div className="stat-label">Children</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{parentSummary.total_balance} UGX</div>
              <div className="stat-label">Total Balance</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{parentSummary.today_transactions}</div>
              <div className="stat-label">Today's Transactions</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{parentSummary.today_spending} UGX</div>
              <div className="stat-label">Today's Spending</div>
            </div>
          </div>
        </div>
      )}

      <div className="parent-dashboard">
        <div className="student-selector">
          <h3>My Children ({students.length})</h3>
          {loading && <div className="loading">Loading...</div>}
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
                  <div className="student-transactions">
                    {student.today_transactions} transactions today
                  </div>
                </div>
              </div>
            ))}
            {students.length === 0 && !loading && (
              <div className="no-students">
                No children registered under your account.
                <br />
                <small>Your phone: {user?.phone}</small>
              </div>
            )}
          </div>
        </div>

        {selectedStudent && (
          <div className="student-details">
            <div className="tab-navigation">
              <button 
                className={`tab-button ${activeTab === 'limits' ? 'active' : ''}`}
                onClick={() => setActiveTab('limits')}
              >
                💰 Spending Limits
              </button>
              <button 
                className={`tab-button ${activeTab === 'transactions' ? 'active' : ''}`}
                onClick={() => setActiveTab('transactions')}
              >
                📋 All Transactions ({transactions.length})
              </button>
            </div>

            {activeTab === 'limits' && (
              <div className="detail-section">
                <h3>Spending Controls for {selectedStudent.name}</h3>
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
            )}

            {activeTab === 'transactions' && (
              <div className="detail-section">
                <div className="transaction-header">
                  <h3>All Transactions for {selectedStudent.name}</h3>
                  <div className="transaction-summary">
                    Total Spent: <strong>{getTotalSpent()} UGX</strong>
                    {loading && <span style={{marginLeft: '1rem'}}>Loading...</span>}
                  </div>
                </div>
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
                            {new Date(txn.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-transactions">
                      {loading ? 'Loading transactions...' : 'No transactions found for this student'}
                    </div>
                  )}
                </div>
              </div>
            )}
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

export default ParentPortal;