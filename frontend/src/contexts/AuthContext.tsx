import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../lib/endpoints';
import type { User } from '../lib/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  startGuest: () => Promise<User>;
  upgrade: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<User | null>;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUserState(null);
  }, []);

  const refresh = useCallback(async (): Promise<User | null> => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUserState(null);
      return null;
    }
    try {
      const { user: fresh } = await authApi.me();
      setUserState(fresh);
      return fresh;
    } catch {
      logout();
      return null;
    }
  }, [logout]);

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      if (!localStorage.getItem('token')) {
        setLoading(false);
        return;
      }
      const fresh = await refresh();
      if (!cancelled) {
        setUserState(fresh);
        setLoading(false);
      }
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  useEffect(() => {
    const handler = () => setUserState(null);
    window.addEventListener('auth:unauthorized', handler);
    return () => window.removeEventListener('auth:unauthorized', handler);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: loggedIn } = await authApi.login({ email, password });
    localStorage.setItem('token', token);
    setUserState(loggedIn);
    return loggedIn;
  }, []);

  const startGuest = useCallback(async () => {
    const { token, user: guest } = await authApi.guest();
    localStorage.setItem('token', token);
    setUserState(guest);
    return guest;
  }, []);

  const upgrade = useCallback(async (name: string, email: string, password: string) => {
    const { token, user: upgraded } = await authApi.upgrade({ name, email, password });
    localStorage.setItem('token', token);
    setUserState(upgraded);
    return upgraded;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const { token, user: created } = await authApi.register({ name, email, password });
    localStorage.setItem('token', token);
    setUserState(created);
    return created;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, startGuest, upgrade, logout, refresh, setUser: setUserState }),
    [user, loading, login, register, startGuest, upgrade, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
