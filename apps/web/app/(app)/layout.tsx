'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/components/auth-provider';
import { LibrarySelectionHost } from '@/components/documents/library-selection-host';
import { AppShell } from '@/components/shell/app-shell';
import { LibrarySelectionProvider } from '@/lib/use-library-selection';

/**
 * Shell pour les routes authentifiées ; vitrine `/` sans chrome.
 * Toujours rendre `{children}` (même pendant le gate auth) : sinon Next
 * Instant Navigation (`cacheComponents`) lève `instant-unrendered-segment`.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (!loading && !user) {
    return children;
  }

  return (
    <LibrarySelectionProvider>
      <AppShell>
        {children}
        {user ? <LibrarySelectionHost /> : null}
      </AppShell>
    </LibrarySelectionProvider>
  );
}
