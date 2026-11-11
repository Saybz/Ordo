'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import {
  DemarcheCategoryTabs,
  type DemarcheCategory,
} from '@/components/demarches/demarche-category-tabs';
import { CreateDemarcheDialog } from '@/components/demarches/demarche-dialogs';
import { DEMARCHE_LIST_GRID_MD } from '@/components/demarches/demarche-list-grid';
import { DemarcheListCard } from '@/components/demarches/demarche-list-card';
import {
  useRegisterPageRefresh,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { createDemarche, listDemarches } from '@/lib/api/demarches';
import { demarcheDueUrgency } from '@/lib/demarche-due';
import { pageMeasure } from '@/lib/page-measure';
import { useWhen } from '@/lib/use-when';
import { EmptyState } from '@/components/ui/empty-state';
import { DemarchesListSkeleton } from '@/components/ui/skeleton';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]';

export default function DemarchesPage() {
  return (
    <Suspense fallback={<DemarchesPageFallback />}>
      <DemarchesContent />
    </Suspense>
  );
}

function DemarchesPageFallback() {
  return (
    <div className={pageMeasure.list}>
      <header className="mb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="hidden text-2xl font-semibold tracking-tight text-[var(--text-primary)] md:block md:text-3xl">
              Démarches
            </h1>
          </div>
        </div>
      </header>
      <DemarchesListSkeleton />
    </div>
  );
}

function DemarchesContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const refreshShell = useRefreshShellBadge();
  const [items, setItems] = useState<DemarcheSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [category, setCategory] = useState<DemarcheCategory>('en_cours');
  const fromQuery = searchParams.get('nouvelle') === '1';
  const dialogOpen = createOpen || fromQuery;

  const load = useCallback(async () => {
    setState('loading');
    try {
      setItems(await listDemarches());
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      setItems(await listDemarches());
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);

  const enCours = useMemo(
    () => items.filter((d) => d.state === 'en_cours'),
    [items],
  );
  const terminees = useMemo(
    () => items.filter((d) => d.state === 'terminee'),
    [items],
  );
  const overdueCount = useMemo(
    () =>
      enCours.filter((d) => demarcheDueUrgency(d.dueOn) === 'overdue').length,
    [enCours],
  );

  const { overdue, soon, later } = useMemo(() => {
    if (category !== 'en_cours') {
      return {
        overdue: [] as DemarcheSummary[],
        soon: [] as DemarcheSummary[],
        later: terminees,
      };
    }
    const late: DemarcheSummary[] = [];
    const upcoming: DemarcheSummary[] = [];
    const other: DemarcheSummary[] = [];
    for (const d of enCours) {
      const urgency = demarcheDueUrgency(d.dueOn);
      if (urgency === 'overdue') late.push(d);
      else if (urgency === 'soon') upcoming.push(d);
      else other.push(d);
    }
    return { overdue: late, soon: upcoming, later: other };
  }, [category, enCours, terminees]);

  const visibleCount = overdue.length + soon.length + later.length;
  const sectionCount =
    (overdue.length > 0 ? 1 : 0) +
    (soon.length > 0 ? 1 : 0) +
    (later.length > 0 ? 1 : 0);
  const showSectionTitles = category === 'en_cours' && sectionCount > 1;

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  function closeCreate() {
    setCreateOpen(false);
    if (fromQuery) router.replace('/demarches', { scroll: false });
  }

  function onItemChanged(id: string, next: DemarcheSummary | null) {
    setItems((prev) => {
      if (next === null) return prev.filter((d) => d.id !== id);
      return prev.map((d) => (d.id === id ? next : d));
    });
    refreshShell();
  }

  return (
    <div className={pageMeasure.list}>
      <header className="mb-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="hidden text-2xl font-semibold tracking-tight text-[var(--text-primary)] md:block md:text-3xl">
              Démarches
            </h1>
          </div>
          <button
            type="button"
            className={`${btnPrimary} w-full shrink-0 justify-center sm:w-auto`}
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Nouvelle démarche
          </button>
        </div>
      </header>

      {state === 'loading' ? (
        <DemarchesListSkeleton />
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void load()}
          >
            Réessayer
          </button>
        </p>
      ) : items.length === 0 ? (
        <EmptyState
          message="Créez une démarche pour regrouper des documents autour d’un objectif — sans les déplacer."
          action={{
            label: 'Nouvelle démarche',
            onClick: () => setCreateOpen(true),
          }}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <DemarcheCategoryTabs
            value={category}
            enCoursCount={enCours.length}
            termineesCount={terminees.length}
            overdueCount={overdueCount}
            onChange={setCategory}
          />

          {visibleCount === 0 ? (
            <EmptyState
              message={
                category === 'en_cours'
                  ? 'Rien en cours. Créez une démarche ou rouvrez-en une terminée.'
                  : 'Aucune démarche terminée pour l’instant.'
              }
              action={
                category === 'en_cours'
                  ? {
                      label: 'Nouvelle démarche',
                      onClick: () => setCreateOpen(true),
                    }
                  : undefined
              }
            />
          ) : (
            <div className="flex flex-col gap-4">
              {overdue.length > 0 ? (
                <DemarcheListSection
                  title={showSectionTitles ? 'En retard' : undefined}
                  items={overdue}
                  onItemChanged={onItemChanged}
                  showHeaders
                />
              ) : null}
              {soon.length > 0 ? (
                <DemarcheListSection
                  title={showSectionTitles ? 'Bientôt' : undefined}
                  items={soon}
                  onItemChanged={onItemChanged}
                  showHeaders={overdue.length === 0}
                />
              ) : null}
              {later.length > 0 ? (
                <DemarcheListSection
                  title={
                    showSectionTitles
                      ? category === 'en_cours'
                        ? 'Plus tard'
                        : undefined
                      : undefined
                  }
                  items={later}
                  onItemChanged={onItemChanged}
                  showHeaders={overdue.length === 0 && soon.length === 0}
                />
              ) : null}
            </div>
          )}
        </div>
      )}

      <CreateDemarcheDialog
        open={dialogOpen}
        onClose={closeCreate}
        onConfirm={async (name) => {
          const created = await createDemarche({ name });
          refreshShell();
          router.push(`/demarches/${created.id}`);
        }}
      />
    </div>
  );
}

function DemarcheListSection({
  title,
  items,
  onItemChanged,
  showHeaders,
}: {
  title?: string;
  items: DemarcheSummary[];
  onItemChanged: (id: string, next: DemarcheSummary | null) => void;
  showHeaders: boolean;
}) {
  return (
    <section className="min-w-0">
      {title ? (
        <h2 className="mb-2 px-0.5 text-xs font-semibold tracking-wide text-[var(--text-tertiary)] uppercase">
          {title}
        </h2>
      ) : null}
      <ul
        role="tabpanel"
        className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]"
      >
        {showHeaders ? (
          <li
            aria-hidden
            className={`hidden border-b border-[var(--border-default)] bg-[var(--background-subtle)]/60 py-2 text-[10px] font-medium tracking-wide text-[var(--text-tertiary)] uppercase ${DEMARCHE_LIST_GRID_MD}`}
          >
            <span aria-hidden />
            <span>Nom</span>
            <span>Docs</span>
            <span className="text-right">Échéance</span>
            <span aria-hidden />
          </li>
        ) : null}
        {items.map((item) => (
          <DemarcheListCard
            key={item.id}
            item={item}
            onChanged={(next) => onItemChanged(item.id, next)}
          />
        ))}
      </ul>
    </section>
  );
}
