import api from './api';

export const appService = {
  async apply(applicationData) {
    const response = await api.post('/applications', applicationData);
    return response.data;
  },

  async getMyApplications(params = {}) {
    const response = await api.get('/applications/my', { params });
    return response.data;
  },

  async getApplicationById(id) {
    const response = await api.get(`/applications/${id}`);
    return response.data;
  },

  async updateStatus(id, statusData) {
    const response = await api.patch(`/applications/${id}/status`, statusData);
    return response.data;
  },

  async updateNotesAndRecruiter(id, payload) {
    const response = await api.patch(`/applications/${id}/notes`, payload);
    return response.data;
  },

  async deleteApplication(id) {
    const response = await api.delete(`/applications/${id}`);
    return response.data;
  },

  async getStudentDashboardStats() {
    const response = await api.get('/applications/stats/student');
    return response.data;
  },

  async getNotifications() {
    const response = await api.get('/notifications');
    return response.data;
  },

  async markNotificationRead(id) {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },

  async markAllNotificationsRead() {
    const response = await api.patch('/notifications/read-all');
    return response.data;
  }
};
