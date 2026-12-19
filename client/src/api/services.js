import { apiClient } from './client.js';

export const authApi = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data.data),
};

export const dashboardApi = {
  getStats: () => apiClient.get('/dashboard/stats').then((r) => r.data.data),
};

export const applicationsApi = {
  list: (params) => apiClient.get('/applications', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/applications/${id}`).then((r) => r.data.data),
  create: (payload) => apiClient.post('/applications', payload).then((r) => r.data.data),
  update: (id, payload) => apiClient.patch(`/applications/${id}`, payload).then((r) => r.data.data),
  remove: (id) => apiClient.delete(`/applications/${id}`).then((r) => r.data.data),
};

export const interviewsApi = {
  list: (params) => apiClient.get('/interviews', { params }).then((r) => r.data.data),
  create: (payload) => apiClient.post('/interviews', payload).then((r) => r.data.data),
  update: (id, payload) => apiClient.patch(`/interviews/${id}`, payload).then((r) => r.data.data),
  remove: (id) => apiClient.delete(`/interviews/${id}`).then((r) => r.data.data),
};
