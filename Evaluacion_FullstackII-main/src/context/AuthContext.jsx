import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()));
  const [sessionError, setSessionError] = useState('');

  const loadSession = useCallback(async () => {
    try {
      return { user: await api.me(), error: '' };
    } catch (error) {
      if (error?.status === 401) {
        tokenStore.clear();
        return { user: null, error: '' };
      }
      return {
        user: null,
        error: 'No se pudo validar la sesión. Comprueba tu conexión e inténtalo de nuevo.',
      };
    }
  }, []);

  const restoreSession = useCallback(async () => {
    if (!tokenStore.get()) return null;

    setLoading(true);
    setSessionError('');
    try {
      const result = await loadSession();
      setUser(result.user);
      setSessionError(result.error);
      return result.user;
    } finally {
      setLoading(false);
    }
  }, [loadSession]);

  useEffect(() => {
    if (!tokenStore.get()) return undefined;
    let active = true;

    loadSession()
      .then((result) => {
        if (!active) return;
        setUser(result.user);
        setSessionError(result.error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [loadSession]);

  const guardarSesion = useCallback((data) => {
    tokenStore.set(data.accessToken, data.refreshToken);
    setUser(data.usuario);
    setSessionError('');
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
    setSessionError('');
  }, []);

  const hasRole = useCallback(
    (...roles) => Boolean(user) && roles.includes(user.rol),
    [user]
  );

  const refreshUser = useCallback(async () => {
    const u = await api.me();
    setUser(u);
    setSessionError('');
    return u;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionError,
      retrySession: restoreSession,
      login,
      register,
      logout,
      hasRole,
      refreshUser,
    }),
    [user, loading, sessionError, restoreSession, login, register, logout, hasRole, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};