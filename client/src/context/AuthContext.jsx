import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, userApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session from the httpOnly cookie
  useEffect(() => {
    userApi
      .me()
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('auth:expired', expired);
    return () => window.removeEventListener('auth:expired', expired);
  }, []);

  const login = useCallback(async (identifier, password) => {
    const r = await authApi.login(identifier, password);
    setUser(r.user);
    return r.user;
  }, []);

  const register = useCallback(async (fields, avatar) => {
    const r = await authApi.register(fields, avatar);
    setUser(r.user);
    return r.user;
  }, []);

  const logout = useCallback(async (all = false) => {
    try {
      await (all ? authApi.logoutAll() : authApi.logout());
    } finally {
      setUser(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    const r = await userApi.me();
    setUser(r.user);
    return r.user;
  }, []);

  const value = useMemo(() => ({ user, setUser, loading, login, register, logout, refresh }), [user, loading, login, register, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
