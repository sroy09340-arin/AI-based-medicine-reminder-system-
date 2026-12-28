import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';
import { tokenStorage } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStorage.getUser());
  const [isInitializing, setIsInitializing] = useState(true);
  const [authNotice, setAuthNotice] = useState('');

  const logout = useCallback((notice = '') => {
    tokenStorage.clear();
    setUser(null);
    setAuthNotice(notice);
  }, []);

  // Re-verify existing JWT session against /api/auth/me/ on mount
  useEffect(() => {
    let active = true;

    async function verifySession() {
      const token = tokenStorage.getAccess();
      if (!token) {
        if (active) setIsInitializing(false);
        return;
      }
      try {
        const me = await authApi.me();
        if (active) {
          tokenStorage.setUser(me);
          setUser(me);
        }
      } catch (err) {
        // If 401/refresh already failed, interceptor clears tokens
        if (err?.response?.status === 401) {
          tokenStorage.clear();
          if (active) setUser(null);
        }
      } finally {
        if (active) setIsInitializing(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      logout('Your session expired. Please log in again.');
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [logout]);

  const login = useCallback(async ({ username, password }) => {
    const tokens = await authApi.login({ username, password });
    tokenStorage.setTokens(tokens);
    const me = await authApi.me();
    tokenStorage.setUser(me);
    setUser(me);
    setAuthNotice('');
    return me;
  }, []);

  const register = useCallback(async (payload) => {
    return authApi.register(payload);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await authApi.me();
    tokenStorage.setUser(me);
    setUser(me);
    return me;
  }, []);

  const isAdmin = Boolean(
    user && (user.role === 'admin' || user.is_staff === true || user.is_superuser === true)
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin,
        isInitializing,
        authNotice,
        clearAuthNotice: () => setAuthNotice(''),
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
