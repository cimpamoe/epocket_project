import React, { useState } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!username || !password) {
      setMessage('❌ Please enter both username and password');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        username,
        password
      });

      const { token, user } = response.data;
      
      // Store token and user info
      localStorage.setItem('epocket_token', token);
      localStorage.setItem('epocket_user', JSON.stringify(user));
      
      setMessage('✅ Login successful! Redirecting...');
      
      // Notify parent component
      setTimeout(() => {
        onLogin(user);
      }, 1000);

    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = error.response?.data?.error || 'Login failed. Please check if backend is running.';
      setMessage(`❌ ${errorMessage}`);
    }
    
    setIsLoading(false);
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>💰 ePocket Money System</h1>
          <p>Secure Digital Wallet for Ugandan Schools</p>
        </div>

        <form onSubmit={handleLogin} className="login-form">
          <div className="input-group">
            <label>👤 Username:</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              disabled={isLoading}
            />
          </div>

          <div className="input-group">
            <label>🔒 Password:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              disabled={isLoading}
            />
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className="login-btn"
          >
            {isLoading ? '🔐 Logging in...' : '🚀 Login to System'}
          </button>
        </form>

        {message && (
          <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
            {message}
          </div>
        )}

        <div className="login-info">
          <h3>Demo Accounts:</h3>
          <div className="demo-accounts">
            <div className="demo-account">
              <strong>Vendor Access:</strong> vendor / vendor123
            </div>
            <div className="demo-account">
              <strong>Admin Access:</strong> admin / admin123
            </div>
            <div className="demo-account">
              <strong>Parent Access:</strong> parent / parent123
            </div>
          </div>
          <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#8C7569' }}>
            <strong>Backend Status:</strong> Make sure backend is running on http://localhost:5000
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;