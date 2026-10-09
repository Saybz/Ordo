'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { Download, Star } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AppShell } from '@/components/shell/app-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { downloadDocument, getDocument } from '@/lib/api/documents';
import { useWhen } from '@/lib/use-when';

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [doc, setDoc] = useState<DocumentSummary | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    try {
      setDoc(await getDocument(id));
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [id]);

  useWhen(Boolean(user), load);

  async function onDownload() {
    if (!id) return;
    try {
      const { url } = await downloadDocument(id);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : 'Téléchargement impossible',
      );
    }
  }

  return (
    <AppShell>
      <p className="mb-4 text-sm text-[var(--text-tertiary)]">
        <Link href="/documents" className="hover:text-[var(--text-brand)]">
          ← Documents
        </Link>
      </p>

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' || !doc ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error ?? 'Document introuvable'}
        </p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)]">
                {doc.title}
              </h1>
              {doc.favori ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
                  <Star
                    aria-hidden
                    className="h-3.5 w-3.5 fill-[var(--status-warning-accent)] text-[var(--status-warning-accent)]"
                    strokeWidth={1.75}
                  />
                  Favori
                </span>
              ) : null}
            </div>

            <section className="rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-6">
              <h2 className="mb-4 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                Aperçu du document
              </h2>
              <p className="mb-4 text-sm text-[var(--text-secondary)]">
                L’aperçu intégré arrive plus tard. Ouvrez le fichier via une URL
                signée courte fournie par l’API (aucune clé MinIO dans le
                navigateur).
              </p>
              <button
                type="button"
                onClick={() => void onDownload()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
              >
                <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                Ouvrir / télécharger
              </button>
            </section>
          </div>

          <aside className="flex flex-col gap-4">
            <section className="rounded-3xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-5">
              <h2 className="mb-3 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                Informations
              </h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-tertiary)]">Statut</dt>
                  <dd>
                    <StatusBadge status={doc.readingStatus} />
                    {doc.readingStatus === 'pret' ? (
                      <span className="text-[var(--text-secondary)]">Prêt</span>
                    ) : null}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-tertiary)]">Fichier</dt>
                  <dd className="truncate text-right font-medium">
                    {doc.originalFilename}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--text-tertiary)]">Type</dt>
                  <dd className="font-medium">{doc.mimeType}</dd>
                </div>
              </dl>
            </section>

            <section className="rounded-3xl border border-dashed border-[var(--border-default)] bg-[var(--background-subtle)] p-5 text-center text-sm text-[var(--text-secondary)]">
              Analyse de l&apos;assistant à venir.
            </section>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
