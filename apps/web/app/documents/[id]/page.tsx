'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useCallback, useState, type ReactNode } from 'react';
import { Download, RefreshCw, Star, Trash2 } from 'lucide-react';
import type { AlerteSummary, DocumentSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DeleteDocumentDialog } from '@/components/documents/delete-document-dialog';
import { DocumentPreview } from '@/components/documents/document-preview';
import { AppShell, useRefreshShellBadge } from '@/components/shell/app-shell';
import { StatusBadge } from '@/components/ui/status-badge';
import { listOpenAlertes } from '@/lib/api/alertes';
import {
  downloadDocument,
  getDocument,
  markDocumentOpened,
  rereadDocument,
  updateDocument,
} from '@/lib/api/documents';
import { fileKindLabel } from '@/lib/document-preview';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

function DeskButton({
  label,
  onClick,
  disabled,
  tone = 'default',
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border bg-[var(--background-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-brand)] disabled:cursor-not-allowed disabled:opacity-60 ${
        tone === 'danger'
          ? 'border-[var(--border-default)] text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]'
          : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]'
      }`}
    >
      {children}
    </button>
  );
}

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
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [alertes, setAlertes] = useState<AlerteSummary[]>([]);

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
      void listOpenAlertes()
        .then((open) =>
          setAlertes(open.filter((alerte) => alerte.documentId === id)),
        )
        .catch(() => setAlertes([]));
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
    if (!doc) return;
    setDownloadError(null);
    try {
      const download = await downloadDocument(doc.id);
      const anchor = document.createElement('a');
      anchor.href = download.url;
      anchor.download = doc.originalFilename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (err) {
      setDownloadError(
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
      {state === 'ready' && doc ? (
        <div className="sticky -top-[calc(1.5rem+1px)] z-20 -mx-4 -mt-6 mb-4 border-b border-[var(--border-default)] bg-[var(--background-default)] px-4 py-3 md:-top-8 md:-mx-6 md:-mt-8 md:px-6 lg:-top-10 lg:-mx-10 lg:-mt-10 lg:px-10">
          <div className="mx-auto w-full max-w-3xl">
            <p className="text-sm text-[var(--text-tertiary)]">
              <Link
                href="/documents"
                className="hover:text-[var(--text-brand)]"
              >
                ← Documents
              </Link>
            </p>
            <div className="mt-1 flex items-center gap-3">
              <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-[var(--text-primary)] md:text-xl">
                {doc.title}
              </h1>
              <div className="flex shrink-0 gap-2">
                <DeskButton
                  label={
                    doc.favori ? 'Retirer des favoris' : 'Ajouter aux favoris'
                  }
                  disabled={favoriPending}
                  onClick={() => void onToggleFavori()}
                >
                  <Star
                    aria-hidden
                    className={
                      doc.favori
                        ? 'h-5 w-5 fill-[var(--status-warning-accent)] text-[var(--status-warning-accent)]'
                        : 'h-5 w-5'
                    }
                    strokeWidth={1.75}
                  />
                </DeskButton>
                <DeskButton
                  label="Télécharger"
                  onClick={() => void onDownload()}
                >
                  <Download
                    aria-hidden
                    className="h-5 w-5"
                    strokeWidth={1.75}
                  />
                </DeskButton>
                <DeskButton
                  label="Supprimer"
                  tone="danger"
                  onClick={() => setDeleting(true)}
                >
                  <Trash2 aria-hidden className="h-5 w-5" strokeWidth={1.75} />
                </DeskButton>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className="mb-4 text-sm text-[var(--text-tertiary)]">
          <Link href="/documents" className="hover:text-[var(--text-brand)]">
            ← Documents
          </Link>
        </p>
      )}

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' || !doc ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error ?? 'Document introuvable'}
        </p>
      ) : (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <p className="flex min-w-0 items-center gap-2 text-sm text-[var(--text-tertiary)]">
            <span className="truncate">{doc.originalFilename}</span>
            <span aria-hidden>·</span>
            <span className="shrink-0">{fileKindLabel(doc.mimeType)}</span>
            <span aria-hidden>·</span>
            {doc.readingStatus === 'pret' ? (
              <span className="shrink-0">Prêt</span>
            ) : (
              <StatusBadge status={doc.readingStatus} />
            )}
          </p>
          {favoriError || downloadError ? (
            <p className="text-xs text-[var(--status-error)]" role="alert">
              {favoriError ?? downloadError}
            </p>
          ) : null}
          {doc.readingStatus === 'illisible' ? (
            <div>
              <button
                type="button"
                onClick={() => void onReread()}
                disabled={rereadPending}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  aria-hidden
                  className={`h-4 w-4 ${rereadPending ? 'animate-spin' : ''}`}
                  strokeWidth={1.75}
                />
                {rereadPending ? 'Relance…' : 'Relire'}
              </button>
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

          <Suspense
            fallback={
              <div
                className="h-[28rem] animate-pulse rounded-sm bg-white shadow-[0_0_0_1px_rgba(26,25,23,0.08)]"
                role="status"
                aria-label="Chargement de l'aperçu"
              />
            }
          >
            <DocumentPreview
              documentId={doc.id}
              mimeType={doc.mimeType}
              title={doc.title}
              alertes={alertes}
            />
          </Suspense>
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
