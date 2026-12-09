import api from './api.js';

export const notificationService = {
  getNotifications: async (params = {}) => {
    const res = await api.get('/notifications', { params });
    return {
      notifications: res.data?.notifications || [],
      unreadCount: res.data?.unreadCount || 0,
      meta: res.data?.meta || {},
    };
  },

  markAsRead: async (id) => {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data;
  },

  markAllAsRead: async () => {
    const res = await api.patch('/notifications/read-all');
    return res.data;
  },

  deleteNotification: async (id) => {
    const res = await api.delete(`/notifications/${id}`);
    return res;
  },
};

export default notificationService;
