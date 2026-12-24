import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Role, UserPublic } from '../shared/types.ts';

interface AuthContextValue {
  user: UserPublic | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserPublic>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function roleHomePath(role: Role): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'SUB_ADMIN':
      return '/admin';
    case 'TEACHER':
      return '/teacher';
    case 'STUDENT':
      return '/student';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);
  // Memory-only token reference (never persisted to localStorage/sessionStorage) as iframe fallback alongside HTTP-only cookie
  const memoryTokenRef = useRef<string | null>(null);

  const apiFetch = useCallback(async (input: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set('X-Requested-With', 'XMLHttpRequest');
    if (memoryTokenRef.current && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${memoryTokenRef.current}`);
    }
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(input, {
      ...init,
      credentials: 'include',
      headers,
    });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch('/api/auth/me');
      if (res.ok) {
        const data = (await res.json()) as { user: UserPublic | null };
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const text = await res.text();
      let data: {
        user?: UserPublic;
        sessionToken?: string;
        error?: string;
      } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(
          `Backend API returned an unexpected response (HTTP ${res.status}). Ensure the Node.js server (npm start) is running.`,
        );
      }
      if (!res.ok || !data.user) {
        if (!text && (res.status === 404 || res.status === 405 || res.status >= 500)) {
          throw new Error(
            `Backend API unreachable (HTTP ${res.status}). Deploy with Dockerfile or nixpacks.toml so the Node.js server runs instead of a static file server.`,
          );
        }
        throw new Error(data.error || text || 'Unable to sign in. Please verify your credentials.');
      }
      if (data.sessionToken) {
        memoryTokenRef.current = data.sessionToken;
      }
      setUser(data.user);
      return data.user;
    },
    [apiFetch],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      memoryTokenRef.current = null;
      setUser(null);
    }
  }, [apiFetch]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

export function usePageMeta(title: string, description?: string): void {
  useEffect(() => {
    document.title = title;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };
    setMeta('meta[property="og:title"]', title);
    if (description) {
      setMeta('meta[name="description"]', description);
      setMeta('meta[property="og:description"]', description);
    }
  }, [title, description]);
}
