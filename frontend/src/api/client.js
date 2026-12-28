import axios from 'axios';
import { tokenStorage } from '../utils/storage';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let refreshQueue = [];

function processQueue(error, newAccessToken = null) {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(newAccessToken);
  });
  refreshQueue = [];
}

apiClient.interceptors.request.use(
  (config) => {
    const token = tokenStorage.getAccess();
    if (token && !config.skipAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const status = error.response?.status;
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login/') ||
      originalRequest.url?.includes('/auth/register/') ||
      originalRequest.url?.includes('/auth/refresh/');

    if (status === 401 && !originalRequest._retry && !isAuthEndpoint && !originalRequest.skipAuth) {
      const refreshToken = tokenStorage.getRefresh();
      if (!refreshToken) {
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({ resolve, reject });
        }).then((newAccess) => {
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(
          `${BASE_URL}/auth/refresh/`,
          { refresh: refreshToken },
          { timeout: 8000 }
        );
        const newAccess = data.access;
        tokenStorage.setTokens({
          access: newAccess,
          refresh: data.refresh || refreshToken,
        });
        processQueue(null, newAccess);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        tokenStorage.clear();
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export function getApiBaseUrl() {
  return BASE_URL;
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (!error.response) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Please check that the backend server is running.';
    }
    return `Unable to reach the backend API (${BASE_URL}). Make sure the server is running.`;
  }
  const { status, data } = error.response;
  if (typeof data === 'string' && data.trim()) {
    return data.length > 220 ? fallback : data;
  }
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.message === 'string') return data.message;
    if (typeof data.error === 'string') return data.error;
    // Collect Django REST Framework field validation errors
    const entries = Object.entries(data);
    if (entries.length) {
      const formatted = entries
        .map(([key, value]) => {
          const text = Array.isArray(value) ? value.join(' ') : String(value);
          return key === 'non_field_errors' ? text : `${key.replace(/_/g, ' ')}: ${text}`;
        })
        .join(' • ');
      return formatted;
    }
  }
  if (status === 401) return 'Invalid username or password.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'Requested resource was not found on the server.';
  if (status >= 500) return 'Server error occurred. Please try again later.';
  return fallback;
}

export function extractFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const mapped = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail' || key === 'non_field_errors' || key === 'message') continue;
    mapped[key] = Array.isArray(value) ? value.join(' ') : String(value);
  }
  return mapped;
}

export function isEndpointNotImplemented(error) {
  const status = error?.response?.status;
  return status === 404 || status === 405 || status === 501;
}
