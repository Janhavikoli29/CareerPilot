import api from './api';

export const officerService = {
  async getStudents(params = {}) {
    const response = await api.get('/officer/students', { params });
    return response.data;
  },

  async getApplications(params = {}) {
    const response = await api.get('/officer/applications', { params });
    return response.data;
  },

  async updateApplicationStage(id, data) {
    const response = await api.patch(`/officer/applications/${id}/stage`, data);
    return response.data;
  },

  async getDrives(params = {}) {
    const response = await api.get('/officer/drives', { params });
    return response.data;
  },

  async createDrive(data) {
    const response = await api.post('/officer/drives', data);
    return response.data;
  },

  async updateDrive(id, data) {
    const response = await api.put(`/officer/drives/${id}`, data);
    return response.data;
  },

  async getStats() {
    const response = await api.get('/officer/stats');
    return response.data;
  },

  async getJobs(params = {}) {
    const response = await api.get('/officer/jobs', { params });
    return response.data;
  }
};
