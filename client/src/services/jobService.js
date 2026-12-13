import api from './api';

export const jobService = {
  async getJobs(params = {}) {
    const response = await api.get('/jobs', { params });
    return response.data;
  },

  async getJobById(id) {
    const response = await api.get(`/jobs/${id}`);
    return response.data;
  },

  async toggleBookmark(id) {
    const response = await api.post(`/jobs/${id}/bookmark`);
    return response.data;
  },

  async getMyBookmarks(params = {}) {
    const response = await api.get('/jobs/bookmarks/my', { params });
    return response.data;
  },

  async createJob(data) {
    const response = await api.post('/jobs', data);
    return response.data;
  },

  async updateJob(id, data) {
    const response = await api.put(`/jobs/${id}`, data);
    return response.data;
  },

  async deleteJob(id) {
    const response = await api.delete(`/jobs/${id}`);
    return response.data;
  }
};
