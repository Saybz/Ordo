'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Clock, FolderInput, TriangleAlert } from 'lucide-react';
import type {
  AlerteSummary,
  DocumentARanger,
  DocumentSummary,
} from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { RecentRow } from '@/components/documents/recent-row';
import { FindingCard } from '@/components/findings/finding-card';
import { AppShell, SyncAVerifierBadge } from '@/components/shell/app-shell';
import { dismissAlerte, listOpenAlertes } from '@/lib/api/alertes';
import { listARanger, listDocuments } from '@/lib/api/documents';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

function SectionTitle({
  icon,
  children,
}: {
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-2 text-[10px] font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
      <span className="text-[var(--text-tertiary)]" aria-hidden>
        {icon}
      </span>
      {children}
    </h2>
  );
}

export default function HomePage() {
  const { user } = useAuth();
  const [alertes, setAlertes] = useState<AlerteSummary[]>([]);
  const [recents, setRecents] = useState<DocumentSummary[]>([]);
  const [aRanger, setARanger] = useState<DocumentARanger[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const [open, docs, proposed] = await Promise.all([
        listOpenAlertes(),
        listDocuments(),
        listARanger(),
      ]);
      setAlertes(open);
      setARanger(proposed);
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
      const [docs, open, proposed] = await Promise.all([
        listDocuments(),
        listOpenAlertes(),
        listARanger(),
      ]);
      setAlertes(open);
      setARanger(proposed);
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
      <SyncAVerifierBadge count={alertes.length} />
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
        <>
          {aRanger.length > 0 ? (
            <section className="mb-10 min-w-0">
              <div className="mb-4 flex items-baseline justify-between">
                <SectionTitle
                  icon={<FolderInput className="h-3 w-3" strokeWidth={1.75} />}
                >
                  À ranger
                </SectionTitle>
                <Link
                  href="/a-ranger"
                  className="text-sm text-[var(--text-brand)]"
                >
                  Voir tout
                </Link>
              </div>
              <ul className="divide-y divide-[var(--border-default)]">
                {aRanger.slice(0, 3).map((document) => (
                  <li key={document.id}>
                    <Link
                      href={`/documents/${document.id}`}
                      className="flex items-baseline justify-between gap-3 py-2 text-sm hover:opacity-80"
                    >
                      <span className="min-w-0 truncate font-medium text-[var(--text-primary)]">
                        {document.title}
                      </span>
                      <span className="shrink-0 text-[var(--text-tertiary)]">
                        {document.rangement.path.join(' / ')}
                        {document.rangement.nouveau ? ' · nouveau' : ''}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <div className="grid min-w-0 grid-cols-1 items-start gap-10 lg:grid-cols-2">
            <section className="min-w-0">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <SectionTitle
                    icon={
                      <TriangleAlert className="h-3 w-3" strokeWidth={1.75} />
                    }
                  >
                    À votre attention
                  </SectionTitle>
                  {alertes.length > 0 ? (
                    <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                      {attentionSummary(alertes)}
                    </p>
                  ) : null}
                </div>
                <Link
                  href="/a-verifier"
                  className="shrink-0 pt-0.5 text-sm text-[var(--text-brand)]"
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
                  {alertes.slice(0, 3).map((a) => (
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

            <section className="min-w-0 lg:sticky lg:top-8 lg:self-start">
              <div className="mb-4 flex items-baseline justify-between">
                <SectionTitle
                  icon={<Clock className="h-3 w-3" strokeWidth={1.75} />}
                >
                  Récemment ajoutés
                </SectionTitle>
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
        </>
      )}
    </AppShell>
  );
}

function attentionSummary(alertes: AlerteSummary[]): string {
  const urgentes = alertes.filter(
    (alerte) => alerte.priority === 'urgente',
  ).length;
  const notes = alertes.length - urgentes;
  const parts = [
    urgentes > 0 ? `${urgentes} urgente${urgentes > 1 ? 's' : ''}` : '',
    notes > 0 ? `${notes} à noter` : '',
  ].filter((part) => part.length > 0);
  const counts = parts.join(' · ');
  if (alertes.length > 3) return `${counts} · les 3 premières sont ici`;
  return counts;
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
