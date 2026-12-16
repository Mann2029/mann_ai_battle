import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { UserProfile } from '../types/api';
import * as authService from '../services/authService';

interface AuthValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (identity: string, password: string) => Promise<UserProfile>;
  register: (input: { username: string; email: string; password: string }) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
}
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const expire = () => setUser(null);
    window.addEventListener('campusone:session-expired', expire);
    authService.restoreSession().then((profile) => {
      if (active) setUser(profile);
    }).catch(() => {
      if (active) setUser(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; window.removeEventListener('campusone:session-expired', expire); };
  }, []);

  const signIn = useCallback(async (identity: string, password: string) => {
    const profile = await authService.login(identity, password);
    setUser(profile);
    return profile;
  }, []);

  const register = useCallback(async (input: { username: string; email: string; password: string }) => {
    const profile = await authService.register(input);
    setUser(profile);
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    try { await authService.logout(); } finally { setUser(null); }
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await authService.restoreSession();
    setUser(profile);
    return profile;
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, register, signOut, refreshProfile }), [user, loading, signIn, register, signOut, refreshProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
