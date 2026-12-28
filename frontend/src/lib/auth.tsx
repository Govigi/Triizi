import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiFetch,
  type AuthUser,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from './api';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  const setSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    saveAuthSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const existingToken = getStoredToken();
    if (!existingToken) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    void apiFetch<{ success?: boolean; user?: AuthUser }>('/auth/me', { token: existingToken })
      .then(({ ok, status, data }) => {
        if (cancelled) return;
        if (ok && data.user) {
          saveAuthSession(existingToken, data.user);
          setUser(data.user);
          setToken(existingToken);
        } else if (status === 401 || status === 403) {
          clearAuthSession();
          setUser(null);
          setToken(null);
        }
      })
      .catch(() => {
        // Keep cached user when API is temporarily unreachable during POC dev
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider.');
  return ctx;
}
