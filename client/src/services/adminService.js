import api from './api.js';

export const adminService = {
  getDashboardStats: async () => {
    const res = await api.get('/admin/dashboard');
    return res.data;
  },

  getUsers: async (params = {}) => {
    const res = await api.get('/admin/users', { params });
    return {
      users: res.data?.users || [],
      meta: res.data?.meta || {},
    };
  },

  updateUser: async (id, userData) => {
    const res = await api.patch(`/admin/users/${id}`, userData);
    return res.data?.user;
  },

  deleteUser: async (id) => {
    const res = await api.delete(`/admin/users/${id}`);
    return res;
  },
};

export default adminService;
