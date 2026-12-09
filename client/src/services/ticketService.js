import api from './api.js';

export const ticketService = {
  getTickets: async (params = {}) => {
    const res = await api.get('/tickets', { params });
    return {
      tickets: res.data?.tickets || [],
      meta: res.data?.meta || {},
    };
  },

  getTicketById: async (id) => {
    const res = await api.get(`/tickets/${id}`);
    return res.data?.ticket;
  },

  createTicket: async (formData) => {
    const res = await api.post('/tickets', formData);
    return res.data?.ticket;
  },

  previewAI: async (payload) => {
    const res = await api.post('/tickets/preview-ai', payload);
    return res.data;
  },

  updateTicket: async (id, data) => {
    const res = await api.patch(`/tickets/${id}`, data);
    return res.data?.ticket;
  },

  assignTicket: async (id, agentId) => {
    const res = await api.patch(`/tickets/${id}/assign`, { agentId });
    return res.data?.ticket;
  },

  addNote: async (id, { message, isInternal }) => {
    const res = await api.post(`/tickets/${id}/notes`, { message, isInternal });
    return res.data;
  },

  uploadAttachments: async (id, formData) => {
    const res = await api.post(`/tickets/${id}/attachments`, formData);
    return res.data?.attachments;
  },

  deleteAttachment: async (id, attachmentId) => {
    const res = await api.delete(`/tickets/${id}/attachments/${attachmentId}`);
    return res.data?.attachments;
  },

  deleteTicket: async (id) => {
    const res = await api.delete(`/tickets/${id}`);
    return res;
  },
};

export default ticketService;
