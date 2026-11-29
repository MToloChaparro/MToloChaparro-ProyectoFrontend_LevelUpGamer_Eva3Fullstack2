import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));

  useEffect(() => {
    const token = tokenStore.get();
    if (!token) {
      setLoading(false);
      return;
    }
    api.me()
      .then(setUser)
      .catch((e) => {
        if (e.status === 401) {
          tokenStore.clear();
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const guardarSesion = useCallback((data) => {
    tokenStore.set(data.accessToken, data.refreshToken);
    setUser(data.usuario);
    return data.usuario;
  }, []);

  const login = useCallback(
    async (correo, password) => guardarSesion(await api.login(correo, password)),
    [guardarSesion]
  );

  const register = useCallback(
    async (datos) => guardarSesion(await api.register(datos)),
    [guardarSesion]
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles) => Boolean(user) && roles.includes(user.rol),
    [user]
  );

  const refreshUser = useCallback(async () => {
    const u = await api.me();
    setUser(u);
    return u;
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, hasRole, refreshUser }),
    [user, loading, login, register, logout, hasRole, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};