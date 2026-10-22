'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DemarcheDueDot } from '@/components/shell/demarche-due-dot';
import { AppShell } from '@/components/shell/app-shell';
import { listDemarches } from '@/lib/api/demarches';
import {
  demarcheDueDotLabel,
  demarcheDuePageLabel,
  demarcheDueUrgency,
} from '@/lib/demarche-due';
import { useWhen } from '@/lib/use-when';
import { PageLoader } from '@/components/ui/ordo-loader';

export default function DemarchesPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<DemarcheSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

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

  const enCours = items.filter((d) => d.state === 'en_cours');
  const terminees = items.filter((d) => d.state === 'terminee');

  return (
    <AppShell onRefresh={() => void refreshQuiet()}>
      <h1 className="mb-2 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        Démarches
      </h1>
      <p className="mb-8 max-w-2xl text-sm text-[var(--text-secondary)]">
        Objectifs que vous menez. Elles rassemblent des documents sans les
        déplacer.
      </p>

      {state === 'loading' ? (
        <PageLoader />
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
        <p className="rounded-2xl border border-dashed border-[var(--border-default)] px-4 py-10 text-center text-sm text-[var(--text-tertiary)]">
          Aucune démarche pour le moment.
        </p>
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
    </AppShell>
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
