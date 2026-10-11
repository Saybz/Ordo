'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { Download, RefreshCw, Star, Trash2 } from 'lucide-react';
import type { DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DeleteDocumentDialog } from '@/components/documents/delete-document-dialog';
import { AppShell, useRefreshShellBadge } from '@/components/shell/app-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  downloadDocument,
  getDocument,
  markDocumentOpened,
  rereadDocument,
  updateDocument,
} from '@/lib/api/documents';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const refreshBadge = useRefreshShellBadge();
  const [deleting, setDeleting] = useState(false);
  const [doc, setDoc] = useState<DocumentSummary | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [favoriPending, setFavoriPending] = useState(false);
  const [favoriError, setFavoriError] = useState<string | null>(null);
  const [rereadPending, setRereadPending] = useState(false);
  const [rereadError, setRereadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    try {
      let fresh = await getDocument(id);
      if (fresh.openedAt == null) {
        try {
          fresh = await markDocumentOpened(id);
          refreshBadge();
        } catch {
          // la fiche s'affiche ; elle reste Non lue si l'ouverture échoue
        }
      }
      setDoc(fresh);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [id, refreshBadge]);

  const refreshQuiet = useCallback(async () => {
    if (!id) return;
    try {
      setDoc(await getDocument(id));
    } catch {
      // garde l'état affiché
    }
  }, [id]);

  useWhen(Boolean(user), load);
  usePollWhile(doc?.readingStatus === 'en_analyse', refreshQuiet);

  async function onToggleFavori() {
    if (!doc || !id || favoriPending) return;
    setFavoriPending(true);
    setFavoriError(null);
    try {
      setDoc(await updateDocument(id, { favori: !doc.favori }));
    } catch (err) {
      setFavoriError(
        err instanceof Error ? err.message : 'Impossible de modifier le favori',
      );
    } finally {
      setFavoriPending(false);
    }
  }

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

  async function onReread() {
    if (!id || !doc || rereadPending || doc.readingStatus !== 'illisible') {
      return;
    }
    setRereadPending(true);
    setRereadError(null);
    try {
      setDoc(await rereadDocument(id));
    } catch (err) {
      setRereadError(
        err instanceof Error
          ? err.message
          : 'Impossible de relancer la lecture',
      );
    } finally {
      setRereadPending(false);
    }
  }

  return (
    <AppShell onRefresh={() => void refreshQuiet()}>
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
              <h1 className="text-2xl font-semibold md:text-3xl text-[var(--text-primary)]">
                {doc.title}
              </h1>
              <div className="flex flex-col items-end gap-1">
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => void onToggleFavori()}
                    disabled={favoriPending}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Star
                      aria-hidden
                      className={
                        doc.favori
                          ? 'h-4 w-4 fill-[var(--status-warning-accent)] text-[var(--status-warning-accent)]'
                          : 'h-4 w-4 text-[var(--text-secondary)]'
                      }
                      strokeWidth={1.75}
                    />
                    {doc.favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(true)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--status-error)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]"
                  >
                    <Trash2
                      aria-hidden
                      className="h-4 w-4"
                      strokeWidth={1.75}
                    />
                    Supprimer
                  </button>
                </div>
                {favoriError ? (
                  <p
                    className="text-xs text-[var(--status-error)]"
                    role="alert"
                  >
                    {favoriError}
                  </p>
                ) : null}
              </div>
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
                  <dd className="text-right">
                    <StatusBadge status={doc.readingStatus} />
                    {doc.readingStatus === 'pret' ? (
                      <span className="text-[var(--text-secondary)]">Prêt</span>
                    ) : null}
                  </dd>
                </div>
                {doc.readingStatus === 'illisible' ? (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => void onReread()}
                      disabled={rereadPending}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RefreshCw
                        aria-hidden
                        className={`h-4 w-4 ${rereadPending ? 'animate-spin' : ''}`}
                        strokeWidth={1.75}
                      />
                      {rereadPending ? 'Relance…' : 'Relire'}
                    </button>
                    <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                      Relance la lecture du fichier (utile pour un scan importé
                      avant l&apos;OCR).
                    </p>
                    {rereadError ? (
                      <p
                        className="mt-1 text-xs text-[var(--status-error)]"
                        role="alert"
                      >
                        {rereadError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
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

      {deleting && doc ? (
        <DeleteDocumentDialog
          doc={doc}
          onClose={() => setDeleting(false)}
          onDeleted={() =>
            router.push(
              doc.folderId ? `/folders/${doc.folderId}` : '/documents',
            )
          }
          onRestored={() => router.push(`/documents/${doc.id}`)}
        />
      ) : null}
    </AppShell>
  );
}
