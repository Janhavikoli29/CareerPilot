import api from './api';

export const adminService = {
  async getUsers(params = {}) {
    const response = await api.get('/admin/users', { params });
    return response.data;
  },

  async toggleUserStatus(id) {
    const response = await api.patch(`/admin/users/${id}/toggle-status`);
    return response.data;
  },

  async approveOfficer(id) {
    const response = await api.patch(`/admin/users/${id}/approve-officer`);
    return response.data;
  },

  async getCompanies(params = {}) {
    const response = await api.get('/admin/companies', { params });
    return response.data;
  },

  async createCompany(data) {
    const response = await api.post('/admin/companies', data);
    return response.data;
  },

  async updateCompany(id, data) {
    const response = await api.put(`/admin/companies/${id}`, data);
    return response.data;
  },

  async getStats() {
    const response = await api.get('/admin/stats');
    return response.data;
  }
};
