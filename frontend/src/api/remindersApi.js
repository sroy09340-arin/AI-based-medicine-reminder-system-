import { apiClient } from './client';

export const remindersApi = {
  async listSchedules() {
    const { data } = await apiClient.get('/reminders/schedules/');
    return Array.isArray(data) ? data : data?.results || [];
  },

  async createSchedule(payload) {
    const { data } = await apiClient.post('/reminders/schedules/', payload);
    return data;
  },

  async updateSchedule(id, payload) {
    const { data } = await apiClient.patch(`/reminders/schedules/${id}/`, payload);
    return data;
  },

  async deleteSchedule(id) {
    await apiClient.delete(`/reminders/schedules/${id}/`);
  },

  async listLogs() {
    const { data } = await apiClient.get('/reminders/logs/');
    return Array.isArray(data) ? data : data?.results || [];
  },

  async createLog(payload) {
    const { data } = await apiClient.post('/reminders/logs/', payload);
    return data;
  },
};
