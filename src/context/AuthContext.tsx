import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from '../lib/api';
import type { UserPublic } from '../shared/types';

interface AuthContextValue {
  user: UserPublic | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<UserPublic>;
  signUp: (data: {
    name: string;
    email: string;
    password: string;
    role: 'customer' | 'technician';
  }) => Promise<UserPublic>;
  demoSignIn: (email: string) => Promise<UserPublic>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<UserPublic | null>;
  updateLocalUser: (user: UserPublic) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<UserPublic | null> => {
    try {
      const res = await apiFetch<{ user: UserPublic | null; token: string | null }>(
        '/api/auth/session'
      );
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    } catch {
      setAuthToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ user: UserPublic; token: string }>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const signUp = useCallback(
    async (data: {
      name: string;
      email: string;
      password: string;
      role: 'customer' | 'technician';
    }) => {
      const res = await apiFetch<{ user: UserPublic; token: string }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const demoSignIn = useCallback(async (email: string) => {
    const res = await apiFetch<{ user: UserPublic; token: string }>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await apiFetch('/api/auth/signout', { method: 'POST' });
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const updateLocalUser = useCallback((updated: UserPublic) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        demoSignIn,
        signOut,
        refreshUser,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
