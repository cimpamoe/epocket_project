import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const AdminPanel = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [newStudent, setNewStudent] = useState({
    student_id: '',
    name: '',
    parent_phone: '',
    initial_balance: 0
  });
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/dashboard`);
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setMessage('❌ Failed to load dashboard data');
    }
  };

  const addStudent = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/admin/students`, newStudent);
      setMessage('✅ Student added successfully!');
      setNewStudent({ student_id: '', name: '', parent_phone: '', initial_balance: 0 });
      loadDashboard(); // Refresh data
    } catch (error) {
      setMessage('❌ Failed to add student');
    }
  };

  if (!dashboardData) {
    return <div className="loading">Loading admin dashboard...</div>;
  }

  return (
    <div className="admin-panel">
      <h2>Administrator Panel</h2>
      
      <div className="dashboard-cards">
        <div className="stat-card">
          <h3>System Overview</h3>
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
          <h3> Add New Student</h3>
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

export default AdminPanel;