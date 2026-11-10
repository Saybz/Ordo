'use client';

import type { AuthUser } from '@ordo/shared-types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import * as authApi from '@/lib/api/auth';
import { isUnauthorized } from '@/lib/api/client';
import { useWhen } from '@/lib/use-when';

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/** Vitrine + login / register perso. `/login` redirige vers `/`. */
const PUBLIC_PATHS = new Set(['/', '/login-perso', '/register']);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const refresh = useCallback(async () => {
    try {
      const me = await Promise.race([
        authApi.me(),
        new Promise<never>((_, reject) => {
          window.setTimeout(() => reject(new Error('auth timeout')), 10_000);
        }),
      ]);
      setUser(me);
    } catch (err) {
      setUser(null);
      if (!isUnauthorized(err)) {
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useWhen(true, refresh);

  useEffect(() => {
    if (loading) return;
    if (pathname === '/login') {
      router.replace('/');
      return;
    }
    const isPublic = PUBLIC_PATHS.has(pathname);
    if (!user && !isPublic) {
      router.replace('/');
    } else if (
      user?.role === 'perso' &&
      (pathname === '/login-perso' || pathname === '/register')
    ) {
      // Déjà en perso → accueil. Une session démo doit pouvoir ouvrir
      // /login-perso ou /register pour basculer.
      router.replace('/');
    }
  }, [loading, user, pathname, router]);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      router.replace('/');
    }
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, setUser, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
