'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import type { AlerteSummary, DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { FindingCard } from '@/components/findings/finding-card';
import { AppShell } from '@/components/shell/app-shell';
import { dismissAlerte, listOpenAlertes } from '@/lib/api/alertes';
import { listAVerifier } from '@/lib/api/documents';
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

  return (
    <AppShell onRefresh={() => void refreshQuiet()}>
      <h1 className="mb-2 text-2xl font-semibold md:text-3xl text-[var(--text-primary)]">
        À vérifier
      </h1>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        Documents qui ont au moins une alerte ouverte.
      </p>

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]">Impossible de charger.</p>
      ) : (
        <div className="grid gap-10 lg:grid-cols-2">
          <section>
            <h2 className="mb-3 text-sm font-semibold">Documents</h2>
            {docs.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                Aucun document à vérifier.
              </p>
            ) : (
              <ul className="space-y-2">
                {docs.map((d) => (
                  <li key={d.id}>
                    <Link
                      href={`/documents/${d.id}`}
                      className="text-[var(--text-primary)] hover:text-[var(--text-brand)]"
                    >
                      {d.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold">Alertes ouvertes</h2>
            {alertes.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                Aucune alerte.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {alertes.map((a) => (
                  <li key={a.id}>
                    <FindingCard
                      alerte={a}
                      documentTitle={titles[a.documentId]}
                      onDismiss={(id) => {
                        void dismissAlerte(id).then(() => load());
                      }}
                    />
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
