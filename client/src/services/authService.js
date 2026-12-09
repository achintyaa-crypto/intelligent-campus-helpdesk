import api from './api.js';

export const authService = {
  login: async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    return res.data;
  },

  register: async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },

  getMe: async () => {
    const res = await api.get('/auth/me');
    return res.data?.user;
  },

  updateProfile: async (data) => {
    const res = await api.put('/auth/profile', data);
    return res.data?.user;
  },

  changePassword: async (passwords) => {
    const res = await api.put('/auth/password', passwords);
    return res.data;
  },

  getAgents: async () => {
    const res = await api.get('/auth/agents');
    return res.data?.agents || [];
  },
};

export default authService;
