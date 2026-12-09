import api from './api.js';

export const slaService = {
  getSLAPolicies: async () => {
    const res = await api.get('/sla');
    return res.data?.policies || [];
  },

  createSLAPolicy: async (policyData) => {
    const res = await api.post('/sla', policyData);
    return res.data?.policy;
  },

  updateSLAPolicy: async (id, policyData) => {
    const res = await api.put(`/sla/${id}`, policyData);
    return res.data?.policy;
  },

  getSLAMetrics: async () => {
    const res = await api.get('/sla/metrics');
    return res.data?.metrics || {};
  },

  triggerManualCheck: async () => {
    const res = await api.post('/sla/check');
    return res.data?.metrics;
  },
};

export default slaService;
