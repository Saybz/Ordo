'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { BottomNav } from '@/components/shell/bottom-nav';
import { MobileDrawer } from '@/components/shell/mobile-drawer';
import { Sidebar } from '@/components/shell/sidebar';
import { TopBar } from '@/components/shell/top-bar';
import type { NavCounts } from '@/components/shell/nav-items';
import { listOpenAlertes } from '@/lib/api/alertes';
import { listDemarches } from '@/lib/api/demarches';
import { listNonLus } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';

const BadgeRefreshContext = createContext<() => void>(() => {});

/** À appeler quand des Documents ou Démarches changent (suppression, restauration, terminer…). */
export function useRefreshShellBadge(): () => void {
  return useContext(BadgeRefreshContext);
}

/** Aligne le compteur « À vérifier » sur le nombre d’Alertes affichées. */
export function SyncAVerifierBadge({ count }: { count: number }) {
  const refresh = useRefreshShellBadge();
  const skip = useRef(true);

  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    refresh();
  }, [count, refresh]);

  return null;
}

export function AppShell({
  children,
  onRefresh,
}: {
  children: ReactNode;
  onRefresh?: () => void;
}) {
  const { user, loading } = useAuth();
  const [counts, setCounts] = useState<NavCounts>({ nonLus: 0, aVerifier: 0 });
  const [demarches, setDemarches] = useState<DemarcheSummary[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  const reloadBadge = useCallback(async () => {
    if (!user) return;
    try {
      const [nonLus, alertes, allDemarches] = await Promise.all([
        listNonLus(),
        listOpenAlertes(),
        listDemarches(),
      ]);
      setCounts({ nonLus: nonLus.length, aVerifier: alertes.length });
      setDemarches(allDemarches.filter((d) => d.state === 'en_cours'));
    } catch {
      /* gate auth gère le 401 */
    }
  }, [user]);

  const refreshBadge = useCallback(() => void reloadBadge(), [reloadBadge]);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useWhen(Boolean(user), reloadBadge);

  if (loading || !user) {
    return (
      <div className="flex min-h-full items-center justify-center text-[var(--text-secondary)]">
        Chargement…
      </div>
    );
  }

  return (
    <BadgeRefreshContext.Provider value={refreshBadge}>
      <div data-shell className="flex h-dvh min-h-0 flex-col">
        <TopBar
          onOpenMenu={() => setMenuOpen(true)}
          onUploaded={() => {
            refreshBadge();
            onRefresh?.();
          }}
        />
        <MobileDrawer
          open={menuOpen}
          onClose={closeMenu}
          counts={counts}
          demarches={demarches}
        />
        <div className="flex min-h-0 flex-1">
          <Sidebar counts={counts} demarches={demarches} />
          <main className="min-h-0 min-w-0 flex-1 overflow-auto px-4 pt-6 pb-28 md:px-6 md:py-8 lg:px-10 lg:py-10">
            {children}
          </main>
        </div>
        <BottomNav counts={counts} />
      </div>
    </BadgeRefreshContext.Provider>
  );
}
