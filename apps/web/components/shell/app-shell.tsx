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
import Link from 'next/link';
import type { DemarcheSummary } from '@ordo/shared-types';
import { AskInlineProvider } from '@/components/ask/ask-inline-dock';
import { useAuth } from '@/components/auth-provider';
import { BottomNav } from '@/components/shell/bottom-nav';
import { MobileDrawer } from '@/components/shell/mobile-drawer';
import { Sidebar } from '@/components/shell/sidebar';
import { TopBar } from '@/components/shell/top-bar';
import type { NavCounts } from '@/components/shell/nav-items';
import { LoadingScreen } from '@/components/ui/ordo-loader';
import { listOpenAlertes } from '@/lib/api/alertes';
import { listDemarches } from '@/lib/api/demarches';
import { listNonLus } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';

const BadgeRefreshContext = createContext<() => void>(() => {});

/**
 * Callback de la page courante (listes) après un import depuis la top bar.
 * Le shell reste monté : chaque page s’enregistre au lieu de passer `onRefresh`.
 */
const PageRefreshContext = createContext<(fn: (() => void) | null) => void>(
  () => {},
);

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

/** Enregistre un rafraîchissement de la page courante après import (top bar). */
export function useRegisterPageRefresh(onRefresh: () => void): void {
  const setPageRefresh = useContext(PageRefreshContext);
  const latest = useRef(onRefresh);

  useEffect(() => {
    latest.current = onRefresh;
  });

  useEffect(() => {
    const stable = () => latest.current();
    setPageRefresh(stable);
    return () => setPageRefresh(null);
  }, [setPageRefresh]);
}

const PageRefreshTriggerContext = createContext<() => void>(() => {});

/** Déclenche le refresh enregistré par la page courante (ex. après bulk sélection). */
export function useTriggerPageRefresh(): () => void {
  return useContext(PageRefreshTriggerContext);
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

/** Chrome persistant (layout `(app)`) : top bar, sidebar, nav. Le contenu passe en `children`. */
export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const cached = user ? cacheFor(user.id) : null;
  const [counts, setCounts] = useState<NavCounts>(
    () => cached?.counts ?? { nonLus: 0, aVerifier: 0 },
  );
  const [demarches, setDemarches] = useState<DemarcheSummary[]>(
    () => cached?.demarches ?? [],
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const pageRefreshRef = useRef<(() => void) | null>(null);

  const setPageRefresh = useCallback((fn: (() => void) | null) => {
    pageRefreshRef.current = fn;
  }, []);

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
  const triggerPageRefresh = useCallback(() => {
    pageRefreshRef.current?.();
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useWhen(Boolean(user), reloadBadge);

  useEffect(() => {
    if (!user) clearShellCache();
  }, [user]);

  /**
   * Toujours rendre `{children}` : sinon Next Instant Navigation
   * (`cacheComponents`) considère le segment page comme « dropped »
   * pendant le gate auth et lève `instant-unrendered-segment`.
   */
  const gated = loading || !user;

  return (
    <BadgeRefreshContext.Provider value={refreshBadge}>
      <PageRefreshContext.Provider value={setPageRefresh}>
        <PageRefreshTriggerContext.Provider value={triggerPageRefresh}>
          <AskInlineProvider>
            {gated ? <LoadingScreen /> : null}
            <div
              data-shell
              className={`flex h-dvh min-h-0 flex-col ${gated ? 'hidden' : ''}`}
              aria-hidden={gated || undefined}
            >
              <TopBar
                onOpenMenu={() => setMenuOpen(true)}
                onUploaded={() => {
                  refreshBadge();
                  triggerPageRefresh();
                }}
              />
              {user?.role === 'demo' ? (
                <p className="shrink-0 border-b border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-2 text-center text-xs text-[var(--text-secondary)] md:px-6">
                  Mode démo — données fictives, réinitialisées chaque jour · pas
                  d’import
                  {' · '}
                  <Link
                    href="/login-perso"
                    className="font-medium text-[var(--text-brand)] hover:underline"
                  >
                    Se connecter
                  </Link>
                </p>
              ) : null}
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
          </AskInlineProvider>
        </PageRefreshTriggerContext.Provider>
      </PageRefreshContext.Provider>
    </BadgeRefreshContext.Provider>
  );
}
