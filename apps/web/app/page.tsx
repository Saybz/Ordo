'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import type { AlerteSummary, DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { RecentRow } from '@/components/documents/recent-row';
import { FindingCard } from '@/components/findings/finding-card';
import { AppShell } from '@/components/shell/app-shell';
import { dismissAlerte, listOpenAlertes } from '@/lib/api/alertes';
import { listDocuments } from '@/lib/api/documents';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

export default function HomePage() {
  const { user } = useAuth();
  const [alertes, setAlertes] = useState<AlerteSummary[]>([]);
  const [recents, setRecents] = useState<DocumentSummary[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const [open, docs] = await Promise.all([
        listOpenAlertes(),
        listDocuments(),
      ]);
      setAlertes(open);
      setRecents(docs.slice(0, 5));
      const map: Record<string, string> = {};
      for (const d of docs) map[d.id] = d.title;
      setTitles(map);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const docs = await listDocuments();
      setRecents(docs.slice(0, 5));
      const map: Record<string, string> = {};
      for (const d of docs) map[d.id] = d.title;
      setTitles(map);
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    recents.some((d) => d.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  async function onDismiss(id: string) {
    try {
      await dismissAlerte(id);
      setAlertes((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Dismiss impossible');
    }
  }

  return (
    <AppShell onRefresh={() => void refreshQuiet()}>
      <h1 className="mb-8 text-2xl font-semibold md:text-3xl tracking-tight text-[var(--text-primary)]">
        Bonjour, {user?.displayName ?? ''}
      </h1>

      {state === 'loading' ? (
        <HomeSkeleton />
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
      ) : (
        <div className="grid gap-10 lg:grid-cols-2">
          <section>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                À votre attention
              </h2>
              <Link
                href="/a-verifier"
                className="text-sm text-[var(--text-brand)]"
              >
                Voir tout
              </Link>
            </div>
            {alertes.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                Rien à signaler pour le moment.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {alertes.slice(0, 5).map((a) => (
                  <li key={a.id}>
                    <FindingCard
                      alerte={a}
                      documentTitle={titles[a.documentId]}
                      onDismiss={(id) => void onDismiss(id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Récemment ajoutés
              </h2>
              <Link
                href="/recents"
                className="text-sm text-[var(--text-brand)]"
              >
                Voir tout
              </Link>
            </div>
            {recents.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                Aucun document. Utilisez Importer pour en ajouter.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-default)]">
                {recents.map((d) => (
                  <li key={d.id}>
                    <RecentRow document={d} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}

function HomeSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2" aria-busy>
      <div className="flex flex-col gap-3">
        <div className="h-5 w-40 rounded bg-[var(--background-subtle)]" />
        <div className="h-20 rounded-2xl bg-[var(--background-subtle)]" />
        <div className="h-20 rounded-2xl bg-[var(--background-subtle)]" />
      </div>
      <div className="flex flex-col gap-3">
        <div className="h-5 w-40 rounded bg-[var(--background-subtle)]" />
        <div className="h-4 w-full rounded bg-[var(--background-subtle)]" />
        <div className="h-4 w-full rounded bg-[var(--background-subtle)]" />
        <div className="h-4 w-3/4 rounded bg-[var(--background-subtle)]" />
      </div>
    </div>
  );
}
