'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { authRequest, refreshSession } from '@/services/auth-api';
import type { AuthUser } from '@/services/auth-api';

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let current = true;
    refreshSession()
      .then((result) => { if (current) setUser(result.user); })
      .catch(() => { if (current) setUser(null); })
      .finally(() => { if (current) setReady(true); });
    return () => { current = false; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authRequest<{ user: AuthUser }>('/auth/login', {
      method: 'POST', body: { email, password },
    });
    setUser(result.user);
    setReady(true);
    return result.user;
  }, []);

  const logout = useCallback(async () => {
    try { await authRequest('/auth/logout', { method: 'POST' }); }
    finally { setUser(null); }
  }, []);

  const value = useMemo(() => ({ user, ready, login, logout }), [user, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
