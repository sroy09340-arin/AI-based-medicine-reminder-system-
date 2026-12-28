import axios from 'axios';
import { apiClient, isEndpointNotImplemented } from './client';
import { readUserScoped, writeUserScoped } from '../utils/storage';
import { getLocalDateString, suggestWaterGoalMl } from '../utils/doseUtils';

const AI_BASE_URL = (import.meta.env.VITE_AI_API_URL || 'http://127.0.0.1:8001/api/v1').replace(
  /\/+$/,
  ''
);

const DEFAULT_PREFS = {
  age: '',
  heightCm: '',
  weightKg: '',
  caregiver: {
    notifyEnabled: false,
    name: '',
    email: '',
    threshold: 3,
  },
  channels: {
    inApp: true,
    webPush: true,
    email: true,
  },
  friendlyAiMessages: true,
};

export const extendedApi = {
  // --- Profile & preferences ---
  getLocalPrefs(userId) {
    const saved = readUserScoped('mediremind_prefs', userId, null);
    return saved
      ? {
          ...DEFAULT_PREFS,
          ...saved,
          caregiver: { ...DEFAULT_PREFS.caregiver, ...(saved.caregiver || {}) },
          channels: { ...DEFAULT_PREFS.channels, ...(saved.channels || {}) },
        }
      : { ...DEFAULT_PREFS };
  },

  async updateProfile(userId, payload) {
    try {
      const { data } = await apiClient.patch('/auth/me/', payload);
      writeUserScoped('mediremind_prefs', userId, {
        ...this.getLocalPrefs(userId),
        age: payload.age ?? '',
        heightCm: payload.height_cm ?? '',
        weightKg: payload.weight_kg ?? '',
      });
      return { data, mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        const current = this.getLocalPrefs(userId);
        const updated = {
          ...current,
          age: payload.age ?? '',
          heightCm: payload.height_cm ?? '',
          weightKg: payload.weight_kg ?? '',
          localFullName: payload.full_name,
          localEmail: payload.email,
        };
        writeUserScoped('mediremind_prefs', userId, updated);
        return { data: updated, mode: 'preview' };
      }
      throw error;
    }
  },

  async updateCaregiver(userId, caregiver) {
    try {
      const { data } = await apiClient.put('/caregiver/', {
        name: caregiver.name,
        email: caregiver.email,
        notify_enabled: caregiver.notifyEnabled,
        escalation_threshold: caregiver.threshold,
      });
      writeUserScoped('mediremind_prefs', userId, {
        ...this.getLocalPrefs(userId),
        caregiver,
      });
      return { data, mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        writeUserScoped('mediremind_prefs', userId, {
          ...this.getLocalPrefs(userId),
          caregiver,
        });
        return { data: caregiver, mode: 'preview' };
      }
      throw error;
    }
  },

  saveChannels(userId, channels) {
    writeUserScoped('mediremind_prefs', userId, {
      ...this.getLocalPrefs(userId),
      channels,
    });
  },

  saveFriendlyToggle(userId, enabled) {
    writeUserScoped('mediremind_prefs', userId, {
      ...this.getLocalPrefs(userId),
      friendlyAiMessages: enabled,
    });
  },

  // --- Water intake ---
  async getWaterState(userId) {
    const prefs = this.getLocalPrefs(userId);
    const suggested = suggestWaterGoalMl({
      age: prefs.age,
      heightCm: prefs.heightCm,
      weightKg: prefs.weightKg,
    });
    try {
      const { data } = await apiClient.get('/water/goal/');
      return {
        goalMl: data.daily_ml || suggested,
        isCustom: Boolean(data.is_custom),
        logs: Array.isArray(data.today_logs) ? data.today_logs : [],
        mode: 'live',
      };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        const stored = readUserScoped('mediremind_water', userId, {
          goalMl: suggested,
          isCustom: false,
          logsByDate: {},
        });
        const today = getLocalDateString();
        return {
          goalMl: stored.isCustom ? stored.goalMl : suggested,
          isCustom: Boolean(stored.isCustom),
          logs: stored.logsByDate?.[today] || [],
          mode: 'preview',
        };
      }
      throw error;
    }
  },

  async setWaterGoal(userId, dailyMl) {
    try {
      const { data } = await apiClient.put('/water/goal/', { daily_ml: dailyMl });
      return { goalMl: data.daily_ml || dailyMl, isCustom: true, mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        const stored = readUserScoped('mediremind_water', userId, { logsByDate: {} });
        writeUserScoped('mediremind_water', userId, {
          ...stored,
          goalMl: dailyMl,
          isCustom: true,
        });
        return { goalMl: dailyMl, isCustom: true, mode: 'preview' };
      }
      throw error;
    }
  },

  async logWater(userId, amountMl) {
    try {
      const { data } = await apiClient.post('/water/log/', { amount_ml: amountMl });
      return { data, mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        const today = getLocalDateString();
        const stored = readUserScoped('mediremind_water', userId, {
          goalMl: 2400,
          isCustom: false,
          logsByDate: {},
        });
        const entry = {
          id: `${Date.now()}`,
          amount_ml: amountMl,
          logged_at: new Date().toISOString(),
        };
        const list = [...(stored.logsByDate?.[today] || []), entry];
        writeUserScoped('mediremind_water', userId, {
          ...stored,
          logsByDate: { ...(stored.logsByDate || {}), [today]: list },
        });
        return { data: entry, logs: list, mode: 'preview' };
      }
      throw error;
    }
  },

  // --- Notifications read state ---
  async fetchNotifications() {
    try {
      const { data } = await apiClient.get('/notifications/');
      return { items: Array.isArray(data) ? data : data?.results || [], mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        return { items: null, mode: 'preview' };
      }
      throw error;
    }
  },

  getReadNotificationIds(userId) {
    return readUserScoped('mediremind_read_notifs', userId, []);
  },

  markNotificationsRead(userId, ids) {
    const existing = new Set(this.getReadNotificationIds(userId));
    ids.forEach((id) => existing.add(id));
    writeUserScoped('mediremind_read_notifs', userId, [...existing]);
  },

  // --- AI prediction service (Week 08 FastAPI or Django proxy) ---
  async predictRisk(features) {
    try {
      const { data } = await apiClient.post('/ai/predict-risk/', features);
      return { data, mode: 'live' };
    } catch (backendErr) {
      if (!isEndpointNotImplemented(backendErr)) throw backendErr;
      try {
        const { data } = await axios.post(`${AI_BASE_URL}/predict-risk`, features, {
          timeout: 3500,
        });
        return { data, mode: 'live-ai' };
      } catch {
        return { data: null, mode: 'preview' };
      }
    }
  },

  // --- Admin user management (Week 09) ---
  async listAdminUsers() {
    try {
      const { data } = await apiClient.get('/admin/users/');
      return { users: Array.isArray(data) ? data : data?.results || [], mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        return { users: null, mode: 'preview' };
      }
      throw error;
    }
  },

  async setUserActiveStatus(id, isActive) {
    try {
      const { data } = await apiClient.patch(`/admin/users/${id}/status/`, {
        is_active: isActive,
      });
      return { data, mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        return { data: { id, is_active: isActive }, mode: 'preview' };
      }
      throw error;
    }
  },

  async deleteAdminUser(id) {
    try {
      await apiClient.delete(`/admin/users/${id}/`);
      return { mode: 'live' };
    } catch (error) {
      if (isEndpointNotImplemented(error)) {
        return { mode: 'preview' };
      }
      throw error;
    }
  },
};
