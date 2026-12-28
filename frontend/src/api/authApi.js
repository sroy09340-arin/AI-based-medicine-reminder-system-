import { apiClient } from './client';

export const authApi = {
  async register({ username, email, first_name, last_name, password }) {
    const { data } = await apiClient.post(
      '/auth/register/',
      { username, email, first_name, last_name, password },
      { skipAuth: true }
    );
    return data;
  },

  async login({ username, password }) {
    const { data } = await apiClient.post(
      '/auth/login/',
      { username, password },
      { skipAuth: true }
    );
    return data; // { access, refresh }
  },

  async refresh(refresh) {
    const { data } = await apiClient.post(
      '/auth/refresh/',
      { refresh },
      { skipAuth: true }
    );
    return data; // { access }
  },

  async me() {
    const { data } = await apiClient.get('/auth/me/');
    return data; // { id, username, email, first_name, last_name, ... }
  },
};
