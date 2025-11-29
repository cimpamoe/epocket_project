import React, { useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const VendorTerminal = ({ user }) => {
  const [studentId, setStudentId] = useState('');
  const [studentInfo, setStudentInfo] = useState(null);
  const [transactionAmount, setTransactionAmount] = useState('');
  const [transactionCategory, setTransactionCategory] = useState('canteen');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Helper function to get auth headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem('epocket_token');
    return {
      headers: { Authorization: `Bearer ${token}` }
    };
  };

  const lookupStudent = async () => {
    if (!studentId.trim()) {
      setMessage('❌ Please enter Student ID');
      return;
    }

    setIsLoading(true);
    setMessage('');
    try {
      const response = await axios.get(
        `${API_BASE}/students/${studentId.trim().toUpperCase()}`,
        getAuthHeaders()
      );
      setStudentInfo(response.data);
      setMessage('✅ Student verified successfully!');
    } catch (error) {
      setStudentInfo(null);
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else if (error.response?.status === 404) {
        setMessage('❌ Student not found. Please check the Student ID.');
      } else {
        setMessage('❌ Error looking up student. Please try again.');
      }
      console.error('Student lookup error:', error);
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
      const response = await axios.post(
        `${API_BASE}/transactions`,
        {
          student_id: studentId,
          vendor_id: 'VENDOR001',
          amount: amount,
          category: transactionCategory,
          photo_verified: true
        },
        getAuthHeaders()
      );

      setMessage(`✅ ${response.data.message} New balance: ${response.data.new_balance} UGX`);
      setTransactionAmount('');
      
      // Refresh student info
      const studentResponse = await axios.get(
        `${API_BASE}/students/${studentId}`,
        getAuthHeaders()
      );
      setStudentInfo(studentResponse.data);
    } catch (error) {
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        const errorMessage = error.response?.data?.error || 'Transaction failed. Please try again.';
        setMessage(`❌ ${errorMessage}`);
      }
      console.error('Transaction error:', error);
    }
    setIsLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('epocket_token');
    localStorage.removeItem('epocket_user');
    window.location.reload();
  };

  const clearForm = () => {
    setStudentId('');
    setStudentInfo(null);
    setTransactionAmount('');
    setMessage('');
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
            <button onClick={clearForm} className="clear-btn">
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

export default VendorTerminal;