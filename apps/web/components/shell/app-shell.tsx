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

/**
 * Chaque page remonte `AppShell` : sans cache, compteurs et Démarches
 * repartent à vide à chaque navigation. Mémoire de session seulement.
 */
type ShellCache = {
  userId: string;
  counts: NavCounts;
  demarches: DemarcheSummary[];
};

let shellCache: ShellCache | null = null;

function clearShellCache(): void {
  shellCache = null;
}

function cacheFor(userId: string): ShellCache | null {
  return shellCache?.userId === userId ? shellCache : null;
}

function sameCounts(a: NavCounts, b: NavCounts): boolean {
  return a.nonLus === b.nonLus && a.aVerifier === b.aVerifier;
}

function sameDemarches(a: DemarcheSummary[], b: DemarcheSummary[]): boolean {
  if (a.length !== b.length) return false;
  return a.every(
    (d, i) =>
      d.id === b[i]?.id &&
      d.name === b[i]?.name &&
      d.dueOn === b[i]?.dueOn &&
      d.state === b[i]?.state,
  );
}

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
  const cached = user ? cacheFor(user.id) : null;
  const [counts, setCounts] = useState<NavCounts>(
    () => cached?.counts ?? { nonLus: 0, aVerifier: 0 },
  );
  const [demarches, setDemarches] = useState<DemarcheSummary[]>(
    () => cached?.demarches ?? [],
  );
  const [menuOpen, setMenuOpen] = useState(false);

  const reloadBadge = useCallback(async () => {
    if (!user) {
      clearShellCache();
      return;
    }
    try {
      const [nonLus, alertes, allDemarches] = await Promise.all([
        listNonLus(),
        listOpenAlertes(),
        listDemarches(),
      ]);
      const nextCounts = { nonLus: nonLus.length, aVerifier: alertes.length };
      const nextDemarches = allDemarches.filter((d) => d.state === 'en_cours');
      shellCache = {
        userId: user.id,
        counts: nextCounts,
        demarches: nextDemarches,
      };
      setCounts((prev) => (sameCounts(prev, nextCounts) ? prev : nextCounts));
      setDemarches((prev) =>
        sameDemarches(prev, nextDemarches) ? prev : nextDemarches,
      );
    } catch {
      /* gate auth gère le 401 */
    }
  }, [user]);

  const refreshBadge = useCallback(() => void reloadBadge(), [reloadBadge]);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useWhen(Boolean(user), reloadBadge);

  useEffect(() => {
    if (!user) clearShellCache();
  }, [user]);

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
