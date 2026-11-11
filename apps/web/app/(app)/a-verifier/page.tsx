'use client';

import { useCallback, useState } from 'react';
import type { AlerteSummary, DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { FindingCard } from '@/components/findings/finding-card';
import {
  useRegisterPageRefresh,
  SyncAVerifierBadge,
} from '@/components/shell/app-shell';
import { ContentReveal } from '@/components/ui/content-reveal';
import { EmptyState } from '@/components/ui/empty-state';
import { FindingListSkeleton } from '@/components/ui/skeleton';
import { dismissAlerte, listOpenAlertes } from '@/lib/api/alertes';
import { listAVerifier } from '@/lib/api/documents';
import { pageMeasure } from '@/lib/page-measure';
import { useWhen } from '@/lib/use-when';

export default function AVerifierPage() {
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [alertes, setAlertes] = useState<AlerteSummary[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [d, a] = await Promise.all([listAVerifier(), listOpenAlertes()]);
      setDocs(d);
      setAlertes(a);
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [d, a] = await Promise.all([listAVerifier(), listOpenAlertes()]);
      setDocs(d);
      setAlertes(a);
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);

  const titles = Object.fromEntries(docs.map((d) => [d.id, d.title]));
  const urgentes = alertes.filter((alerte) => alerte.priority === 'urgente');
  const notes = alertes.filter((alerte) => alerte.priority !== 'urgente');

  async function onDismiss(id: string) {
    try {
      await dismissAlerte(id);
      setAlertes((prev) => prev.filter((alerte) => alerte.id !== id));
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Dismiss impossible');
      throw err;
    }
  }

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  return (
    <div className={pageMeasure.library}>
      <SyncAVerifierBadge count={alertes.length} />
      <h1 className="mb-2 hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
        À vérifier
      </h1>
      <p className="mb-8 max-w-2xl text-sm text-[var(--text-secondary)]">
        Les alertes ouvertes, les plus urgentes d&apos;abord. Chaque carte cite
        le document et la page.
      </p>

      <ContentReveal
        state={state}
        loading={<FindingListSkeleton />}
        error={
          <p className="text-[var(--status-error)]" role="alert">
            Impossible de charger.{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void load()}
            >
              Réessayer
            </button>
          </p>
        }
      >
        {alertes.length === 0 ? (
          <EmptyState
            message="Rien à vérifier pour le moment."
            action={{ label: 'Accueil', href: '/' }}
          />
        ) : (
          <div
            className={
              urgentes.length > 0 && notes.length > 0
                ? 'grid min-w-0 grid-cols-1 items-start gap-8 lg:grid-cols-2'
                : `flex ${pageMeasure.narrow} flex-col gap-8`
            }
          >
            {urgentes.length > 0 && notes.length > 0 ? (
              <p className="text-sm lg:hidden">
                <a href="#a-noter" className="text-[var(--text-brand)]">
                  Voir les {notes.length} à noter
                </a>
              </p>
            ) : null}
            <AlerteGroup
              title="Urgentes"
              alertes={urgentes}
              titles={titles}
              onDismiss={onDismiss}
            />
            <AlerteGroup
              id="a-noter"
              title="À noter"
              alertes={notes}
              titles={titles}
              onDismiss={onDismiss}
              className="lg:sticky lg:top-8 lg:self-start"
            />
          </div>
        )}
      </ContentReveal>
    </div>
  );
}

function AlerteGroup({
  id,
  title,
  alertes,
  titles,
  onDismiss,
  className,
}: {
  id?: string;
  title: string;
  alertes: AlerteSummary[];
  titles: Record<string, string>;
  onDismiss: (id: string) => void | Promise<void>;
  className?: string;
}) {
  if (alertes.length === 0) return null;
  return (
    <section
      id={id}
      className={['min-w-0', className].filter(Boolean).join(' ')}
    >
      <h2 className="mb-3 flex items-baseline gap-2 text-sm font-semibold text-[var(--text-primary)]">
        {title}
        <span className="text-xs font-medium text-[var(--text-tertiary)]">
          {alertes.length}
        </span>
      </h2>
      <ul className="ordo-list-stagger flex flex-col gap-3">
        {alertes.map((alerte) => (
          <li key={alerte.id}>
            <FindingCard
              alerte={alerte}
              documentTitle={titles[alerte.documentId]}
              onDismiss={onDismiss}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
