import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  refreshAccessToken,
  setAccessToken,
  setOnUnauthorizedHandler,
} from '../../services/api';

const AuthContext = createContext(null);

export const ROLE_HOME_PATH = {
  SCHOOL: '/app/school',
  COMPANY: '/app/company',
  STUDENT: '/app/student',
  ADMIN: '/app/admin',
};

export function getRoleHomePath(role) {
  return ROLE_HOME_PATH[role] || '/';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorizedHandler(clearAuth);
  }, [clearAuth]);

  useEffect(() => {
    let active = true;
    async function bootstrapSession() {
      try {
        const data = await refreshAccessToken();
        if (active && data?.user) {
          setUser(data.user);
        }
      } catch {
        if (active) {
          clearAuth();
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    bootstrapSession();
    return () => {
      active = false;
    };
  }, [clearAuth]);

  const login = useCallback(async (credentials) => {
    const res = await apiRequest(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(credentials),
      },
      { skipAuthRefresh: true }
    );
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const demoLogin = useCallback(async (role) => {
    const res = await apiRequest(
      '/auth/demo-login',
      {
        method: 'POST',
        body: JSON.stringify({ role }),
      },
      { skipAuthRefresh: true }
    );
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await apiRequest(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      { skipAuthRefresh: true }
    );
    if (!res.requiresApproval && res.data?.accessToken) {
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest(
        '/auth/logout',
        { method: 'POST' },
        { skipAuthRefresh: true }
      );
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        demoLogin,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider.');
  }
  return ctx;
}
