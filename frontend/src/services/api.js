import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('epocket_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('epocket_token');
      localStorage.removeItem('epocket_user');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  login: (username, password) => 
    api.post('/auth/login', { username, password }),
  
  verify: () => 
    api.get('/auth/verify'),
  
  logout: () => 
    api.post('/auth/logout'),
};

// Students API calls
export const studentsAPI = {
  getStudent: (studentId) => 
    api.get(`/students/${studentId}`),
  
  createStudent: (studentData) => 
    api.post('/students', studentData),
  
  updateBalance: (studentId, amount) => 
    api.patch(`/students/${studentId}/balance`, { amount }),
};

// Transactions API calls
export const transactionsAPI = {
  processTransaction: (transactionData) => 
    api.post('/transactions', transactionData),
  
  getStudentTransactions: (studentId) => 
    api.get(`/transactions/student/${studentId}`),
};

// Parents API calls
export const parentsAPI = {
  getStudents: (parentPhone) => 
    api.get(`/parents/${parentPhone}/students`),
  
  getTransactions: (studentId, days = 7) => 
    api.get(`/parents/${studentId}/transactions?days=${days}`),
  
  updateLimits: (studentId, limits) => 
    api.put(`/parents/${studentId}/limits`, limits),
};

// Admin API calls
export const adminAPI = {
  getDashboard: () => 
    api.get('/admin/dashboard'),
  
  createStudent: (studentData) => 
    api.post('/admin/students', studentData),
};

// Vendors API calls
export const vendorsAPI = {
  getVendors: () => 
    api.get('/vendors'),
};

export default api;