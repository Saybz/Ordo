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
import { DemarcheListCard } from '@/components/demarches/demarche-list-card';
import {
  useRegisterPageRefresh,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { createDemarche, listDemarches } from '@/lib/api/demarches';
import { demarcheDueUrgency } from '@/lib/demarche-due';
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
    <>
      <h1 className="mb-2 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        Démarches
      </h1>
      <p className="mb-8 max-w-3xl text-sm text-[var(--text-secondary)]">
        Objectifs que vous menez. Elles rassemblent des documents sans les
        déplacer.
      </p>
      <DemarchesListSkeleton />
    </>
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
  const visible = category === 'en_cours' ? enCours : terminees;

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
    <>
      <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Démarches
        </h1>
        <button
          type="button"
          className={`${btnPrimary} w-full justify-center sm:ml-auto sm:w-auto`}
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Nouvelle démarche
        </button>
      </div>
      <p className="mb-6 max-w-3xl text-sm text-[var(--text-secondary)]">
        Objectifs que vous menez. Elles rassemblent des documents sans les
        déplacer.
      </p>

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
          message="Aucune démarche pour le moment."
          action={{
            label: 'Nouvelle démarche',
            onClick: () => setCreateOpen(true),
          }}
        />
      ) : (
        <div className="flex max-w-3xl flex-col gap-4">
          <DemarcheCategoryTabs
            value={category}
            enCoursCount={enCours.length}
            termineesCount={terminees.length}
            overdueCount={overdueCount}
            onChange={setCategory}
          />

          {visible.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)]">
              {category === 'en_cours'
                ? 'Aucune démarche en cours.'
                : 'Aucune démarche terminée.'}
            </p>
          ) : (
            <ul
              role="tabpanel"
              className="divide-y divide-[var(--border-default)] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]"
            >
              {visible.map((item) => (
                <DemarcheListCard
                  key={item.id}
                  item={item}
                  onChanged={(next) => onItemChanged(item.id, next)}
                />
              ))}
            </ul>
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
    </>
  );
}
