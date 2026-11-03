'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { LoadingScreen } from '@/components/ui/ordo-loader';

/** Shell pour les routes authentifiées ; vitrine `/` sans chrome. */
export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="flex flex-1 flex-col">
        <LoadingScreen />
      </main>
    );
  }

  if (!user) {
    return children;
  }

  return <AppShell>{children}</AppShell>;
}
