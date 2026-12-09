import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService.js';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('smart_support_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('smart_support_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const freshUser = await authService.getMe();
          setUser(freshUser);
          localStorage.setItem('smart_support_user', JSON.stringify(freshUser));
        } catch (err) {
          console.warn('Session expired or invalid token:', err.message);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [token]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login({ email, password });
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('smart_support_token', data.token);
      localStorage.setItem('smart_support_user', JSON.stringify(data.user));
      return data;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const data = await authService.register(userData);
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('smart_support_token', data.token);
      localStorage.setItem('smart_support_user', JSON.stringify(data.user));
      return data;
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async (role = 'admin') => {
    const credentials = {
      admin: { email: 'admin@smartsupport.com', password: 'Password123!' },
      agent: { email: 'agent1@smartsupport.com', password: 'Password123!' },
      customer: { email: 'customer1@smartsupport.com', password: 'Password123!' },
    };

    const target = credentials[role] || credentials.admin;
    return await login(target.email, target.password);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('smart_support_token');
    localStorage.removeItem('smart_support_user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('smart_support_user', JSON.stringify(updatedUser));
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user && !!token,
    isAdmin: user?.role === 'admin',
    isAgent: user?.role === 'agent',
    isCustomer: user?.role === 'customer',
    login,
    register,
    demoLogin,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
