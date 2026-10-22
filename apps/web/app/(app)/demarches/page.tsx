'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { CreateDemarcheDialog } from '@/components/demarches/demarche-dialogs';
import { DemarcheDueDot } from '@/components/shell/demarche-due-dot';
import {
  useRegisterPageRefresh,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { createDemarche, listDemarches } from '@/lib/api/demarches';
import {
  demarcheDueDotLabel,
  demarcheDuePageLabel,
  demarcheDueUrgency,
} from '@/lib/demarche-due';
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
      <p className="mb-8 max-w-2xl text-sm text-[var(--text-secondary)]">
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

  useEffect(() => {
    if (searchParams.get('nouvelle') !== '1') return;
    setCreateOpen(true);
    router.replace('/demarches', { scroll: false });
  }, [searchParams, router]);

  const enCours = items.filter((d) => d.state === 'en_cours');
  const terminees = items.filter((d) => d.state === 'terminee');

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  function closeCreate() {
    setCreateOpen(false);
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
      <p className="mb-8 max-w-2xl text-sm text-[var(--text-secondary)]">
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
        <div className="flex max-w-2xl flex-col gap-8">
          <DemarcheGroup
            title="En cours"
            items={enCours}
            empty="Aucune démarche en cours."
          />
          {terminees.length > 0 ? (
            <DemarcheGroup title="Terminées" items={terminees} />
          ) : null}
        </div>
      )}

      <CreateDemarcheDialog
        open={createOpen}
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

function DemarcheGroup({
  title,
  items,
  empty,
}: {
  title: string;
  items: DemarcheSummary[];
  empty?: string;
}) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
        {title}
      </h2>
      {items.length === 0 && empty ? (
        <p className="text-sm text-[var(--text-tertiary)]">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <DemarcheListRow key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}

function DemarcheListRow({ item }: { item: DemarcheSummary }) {
  const urgency = demarcheDueUrgency(item.dueOn);
  const dotLabel = demarcheDueDotLabel(item.dueOn);
  const pageLabel = demarcheDuePageLabel(item.dueOn);

  return (
    <li>
      <Link
        href={`/demarches/${item.id}`}
        className="flex items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 transition-colors hover:border-[var(--text-brand)]/40 md:px-5"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-[var(--text-primary)]">
            {item.name}
          </p>
          {pageLabel ? (
            <p className="text-xs text-[var(--text-tertiary)]">
              Date limite {pageLabel}
            </p>
          ) : (
            <p className="text-xs text-[var(--text-tertiary)]">
              Sans date limite
            </p>
          )}
        </div>
        {urgency && dotLabel ? (
          <DemarcheDueDot urgency={urgency} label={dotLabel} announce={false} />
        ) : null}
      </Link>
    </li>
  );
}
