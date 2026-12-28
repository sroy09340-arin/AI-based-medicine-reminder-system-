import { apiClient } from './client';

export const medicinesApi = {
  async list() {
    const { data } = await apiClient.get('/medicines/');
    return Array.isArray(data) ? data : data?.results || [];
  },

  async get(id) {
    const { data } = await apiClient.get(`/medicines/${id}/`);
    return data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/medicines/', payload);
    return data;
  },

  async update(id, payload) {
    const { data } = await apiClient.patch(`/medicines/${id}/`, payload);
    return data;
  },

  async remove(id) {
    await apiClient.delete(`/medicines/${id}/`);
  },
};
