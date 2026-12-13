import api from './api';

export const aiService = {
  async uploadResume(file) {
    const formData = new FormData();
    formData.append('resume', file);

    const response = await api.post('/ai/resume/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  async analyzeResume(resumeText, resumeId = null) {
    const response = await api.post('/ai/resume/analyze', {
      resumeText,
      resumeId
    });
    return response.data;
  },

  async matchJob(payload) {
    const response = await api.post('/ai/resume/match-job', payload);
    return response.data;
  },

  async getAnalysisHistory() {
    const response = await api.get('/ai/resume/history');
    return response.data;
  },

  async getJobRecommendations(params = {}) {
    const response = await api.get('/ai/recommendations', { params });
    return response.data;
  },

  async generateInterviewQuestions(payload) {
    const response = await api.post('/ai/interview/generate', payload);
    return response.data;
  },

  async evaluateInterviewAnswer(payload) {
    const response = await api.post('/ai/interview/evaluate', payload);
    return response.data;
  },

  async getInterviewHistory(params = {}) {
    const response = await api.get('/ai/interview/history', { params });
    return response.data;
  },

  async getInterviewSession(id) {
    const response = await api.get(`/ai/interview/${id}`);
    return response.data;
  }
};
