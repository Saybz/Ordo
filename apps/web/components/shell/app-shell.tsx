'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { useAuth } from '@/components/auth-provider';
import { BottomNav } from '@/components/shell/bottom-nav';
import { Sidebar } from '@/components/shell/sidebar';
import { TopBar } from '@/components/shell/top-bar';
import { listAVerifier } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';

export function AppShell({
  children,
  onRefresh,
}: {
  children: ReactNode;
  onRefresh?: () => void;
}) {
  const { user, loading } = useAuth();
  const [aVerifierCount, setAVerifierCount] = useState(0);
  const [tick, setTick] = useState(0);

  const reloadBadge = useCallback(async () => {
    if (!user) return;
    try {
      const docs = await listAVerifier();
      setAVerifierCount(docs.length);
    } catch {
      /* gate auth gère le 401 */
    }
  }, [user]);

  useWhen(Boolean(user), reloadBadge);
  useWhen(Boolean(user) && tick > 0, reloadBadge);

  if (loading || !user) {
    return (
      <div className="flex min-h-full items-center justify-center text-[var(--text-secondary)]">
        Chargement…
      </div>
    );
  }

  return (
    <div className="flex h-dvh min-h-0 flex-col">
      <TopBar
        onUploaded={() => {
          setTick((t) => t + 1);
          onRefresh?.();
        }}
      />
      <div className="flex min-h-0 flex-1">
        <Sidebar aVerifierCount={aVerifierCount} />
        <main className="min-h-0 min-w-0 flex-1 overflow-auto px-4 pt-6 pb-28 md:px-6 md:py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
      <BottomNav aVerifierCount={aVerifierCount} />
    </div>
  );
}
