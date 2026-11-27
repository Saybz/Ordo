'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/components/auth-provider';
import { LibrarySelectionHost } from '@/components/documents/library-selection-host';
import { AppShell } from '@/components/shell/app-shell';
import { LoadingScreen } from '@/components/ui/ordo-loader';
import { LibrarySelectionProvider } from '@/lib/use-library-selection';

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

  return (
    <LibrarySelectionProvider>
      <AppShell>
        {children}
        <LibrarySelectionHost />
      </AppShell>
    </LibrarySelectionProvider>
  );
}
