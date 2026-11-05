'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useCallback, useRef, useState, type ReactNode } from 'react';
import {
  Download,
  Flag,
  FolderInput,
  GitCompare,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import { InlineRename } from '@/components/ui/inline-rename';
import { RowMenu } from '@/components/ui/row-menu';
import {
  documentPaths,
  type AlerteSummary,
  type DocumentDetail,
  type FolderSummary,
} from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { AddToDemarchePicker } from '@/components/demarches/add-to-demarche-picker';
import { ComparePicker } from '@/components/documents/compare-picker';
import { DeleteDocumentDialog } from '@/components/documents/delete-document-dialog';
import { DocumentDescribePrompt } from '@/components/documents/document-describe-prompt';
import { DocumentLocationDialog } from '@/components/documents/document-row-actions';
import { RangementBand } from '@/components/documents/rangement-band';
import { DocumentNoticeBand } from '@/components/documents/document-notice-band';
import { DocumentPreview } from '@/components/documents/document-preview';
import { DocumentReadingPrompt } from '@/components/documents/document-reading-prompt';
import {
  useRegisterPageRefresh,
  useRefreshShellBadge,
} from '@/components/shell/app-shell';
import { ContentReveal } from '@/components/ui/content-reveal';
import { ReadingStatusLabel } from '@/components/ui/status-badge';
import { useToast } from '@/components/ui/toast-provider';
import { listOpenAlertes } from '@/lib/api/alertes';
import {
  decrireDocument,
  resolveDocumentFileUrl,
  ecarterRangement,
  getDocument,
  ignorerFait,
  markDocumentOpened,
  rangerDocument,
  redecrireDocument,
  rereadDocument,
  updateDocument,
} from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { buildFolderAncestors } from '@/lib/folders-tree';
import { tapHaptic } from '@/lib/haptic';
import { fileKindLabel } from '@/lib/document-preview';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import {
  DocumentDetailSkeleton,
  DocumentSheetSkeleton,
  SkeletonBone,
} from '@/components/ui/skeleton';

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
  const toast = useToast();
  const refreshBadge = useRefreshShellBadge();
  const [deleting, setDeleting] = useState(false);
  const [renamingTitle, setRenamingTitle] = useState(false);
  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [favoriPending, setFavoriPending] = useState(false);
  const [favoriError, setFavoriError] = useState<string | null>(null);
  const [rereadPending, setRereadPending] = useState(false);
  const [rereadError, setRereadError] = useState<string | null>(null);
  const [describePending, setDescribePending] = useState(false);
  const [describeError, setDescribeError] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [demarcheOpen, setDemarcheOpen] = useState(false);
  const [rangementPending, setRangementPending] = useState(false);
  const [rangementError, setRangementError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [redescribePending, setRedescribePending] = useState(false);
  const [redescribeError, setRedescribeError] = useState<string | null>(null);
  const [ignoringFactId, setIgnoringFactId] = useState<string | null>(null);
  const [ignoreError, setIgnoreError] = useState<string | null>(null);
  const describeStarted = useRef<number | null>(null);
  const redecrireSeenAt = useRef<string | null>(null);
  const redecrireStarted = useRef<number | null>(null);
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
      void listFolders()
        .then(setFolders)
        .catch(() => setFolders([]));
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

  /** Chemin du Folder courant (racine → parent), pour le fil d’Ariane. */
  const folderId = doc?.folderId ?? null;
  const currentFolder = folderId
    ? folders.find((f) => f.id === folderId)
    : undefined;
  const folderTrail =
    folderId && currentFolder
      ? [...buildFolderAncestors(folders, folderId), currentFolder]
      : [];

  const refreshQuiet = useCallback(async () => {
    if (!id) return;
    try {
      const fresh = await getDocument(id);
      setDoc(fresh);
      const started = describeStarted.current;
      if (fresh.notice && describeStarted.current != null) {
        setDescribePending(false);
        describeStarted.current = null;
      } else if (started != null && Date.now() - started > 45_000) {
        setDescribePending(false);
        describeStarted.current = null;
        setDescribeError("Ordo n'a pas pu décrire ce document.");
      }
      const seenAt = redecrireSeenAt.current;
      const nextAt = fresh.notice?.updatedAt;
      if (seenAt != null && nextAt && nextAt !== seenAt) {
        redecrireSeenAt.current = null;
        redecrireStarted.current = null;
        setRedescribePending(false);
      } else if (
        redecrireStarted.current != null &&
        Date.now() - redecrireStarted.current > 45_000
      ) {
        redecrireSeenAt.current = null;
        redecrireStarted.current = null;
        setRedescribePending(false);
        setRedescribeError("Ordo n'a pas pu décrire à nouveau ce document.");
      }
    } catch {
      // garde l'état affiché
    }
  }, [id]);

  useWhen(Boolean(user), load);
  usePollWhile(doc?.readingStatus === 'en_analyse', refreshQuiet);
  usePollWhile(
    Boolean(describePending && doc && doc.notice == null),
    refreshQuiet,
  );
  usePollWhile(redescribePending, refreshQuiet);

  async function onAcceptRangement() {
    if (!id || rangementPending) return;
    const place = doc?.rangement?.path.join(' / ');
    setRangementPending(true);
    setRangementError(null);
    try {
      setDoc(await rangerDocument(id));
      tapHaptic();
      if (place) toast({ message: `Rangé dans ${place}` });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Impossible de ranger';
      setRangementError(message);
      toast({ message });
    } finally {
      setRangementPending(false);
    }
  }

  async function onDismissRangement() {
    if (!id || rangementPending) return;
    setRangementPending(true);
    setRangementError(null);
    try {
      setDoc(await ecarterRangement(id));
      tapHaptic();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible de le laisser dans Mes documents';
      setRangementError(message);
      toast({ message });
    } finally {
      setRangementPending(false);
    }
  }

  async function onChooseRangement() {
    setRangementError(null);
    try {
      setFolders(await listFolders());
      setMoving(true);
    } catch (err) {
      setRangementError(
        err instanceof Error
          ? err.message
          : 'Impossible de lister les dossiers',
      );
    }
  }

  async function onToggleFavori() {
    if (!doc || !id || favoriPending) return;
    setFavoriPending(true);
    setFavoriError(null);
    try {
      const updated = await updateDocument(id, { favori: !doc.favori });
      setDoc({ ...updated, notice: doc.notice, rangement: doc.rangement });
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
      const res = await fetch(
        resolveDocumentFileUrl(documentPaths.fichier(doc.id)),
        { credentials: 'include' },
      );
      if (!res.ok) throw new Error('Téléchargement impossible');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = doc.originalFilename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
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
      const updated = await rereadDocument(id);
      setDoc({ ...updated, notice: null, rangement: null });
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

  async function onDescribe() {
    if (
      !id ||
      !doc ||
      describePending ||
      doc.readingStatus !== 'pret' ||
      doc.notice
    ) {
      return;
    }
    setDescribePending(true);
    setDescribeError(null);
    describeStarted.current = Date.now();
    try {
      setDoc(await decrireDocument(id));
    } catch (err) {
      setDescribePending(false);
      setDescribeError(
        err instanceof Error
          ? err.message
          : 'Impossible de décrire le document',
      );
    }
  }

  async function onRedescribe() {
    if (
      !id ||
      !doc?.notice ||
      redescribePending ||
      doc.readingStatus !== 'pret'
    ) {
      return;
    }
    redecrireSeenAt.current = doc.notice.updatedAt ?? '';
    redecrireStarted.current = Date.now();
    setRedescribePending(true);
    setRedescribeError(null);
    try {
      await redecrireDocument(id);
    } catch (err) {
      redecrireSeenAt.current = null;
      redecrireStarted.current = null;
      setRedescribePending(false);
      setRedescribeError(
        err instanceof Error
          ? err.message
          : 'Impossible de décrire à nouveau ce document',
      );
    }
  }

  async function onIgnoreFact(factId: string) {
    if (!id || ignoringFactId) return;
    setIgnoringFactId(factId);
    setIgnoreError(null);
    try {
      setDoc(await ignorerFait(id, factId));
    } catch (err) {
      setIgnoreError(
        err instanceof Error ? err.message : 'Impossible d’ignorer ce fait',
      );
    } finally {
      setIgnoringFactId(null);
    }
  }

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  const showEnBrefColumn =
    Boolean(doc?.notice) ||
    doc?.readingStatus === 'pret' ||
    doc?.readingStatus === 'en_analyse';
  const needsDescribe = doc?.readingStatus === 'pret' && doc.notice == null;
  const isReading = doc?.readingStatus === 'en_analyse';

  return (
    <>
      {state === 'ready' && doc ? (
        <div className="sticky -top-[calc(1.5rem+1px)] z-20 -mx-4 -mt-6 mb-4 border-b border-[var(--border-default)] bg-[var(--background-default)] px-4 py-3 md:-top-8 md:-mx-6 md:-mt-8 md:px-6 lg:-top-10 lg:-mx-10 lg:-mt-10 lg:px-10">
          <div
            className={`mx-auto w-full max-w-3xl ${showEnBrefColumn ? 'xl:max-w-6xl' : ''}`}
          >
            <nav
              aria-label="Fil d'Ariane"
              className="text-sm text-[var(--text-tertiary)]"
            >
              <Link
                href="/documents"
                className="hover:text-[var(--text-brand)]"
              >
                Documents
              </Link>
              {doc.folderId ? (
                folderTrail.length > 0 ? (
                  folderTrail.map((folder) => (
                    <span key={folder.id}>
                      {' '}
                      /{' '}
                      <Link
                        href={`/folders/${folder.id}`}
                        className="hover:text-[var(--text-brand)]"
                      >
                        {folder.name}
                      </Link>
                    </span>
                  ))
                ) : (
                  <span
                    className="ml-1.5 inline-flex items-center gap-1.5"
                    aria-hidden
                  >
                    <span>/</span>
                    <SkeletonBone className="h-3.5 w-20 rounded" />
                  </span>
                )
              ) : null}
            </nav>
            <div className="mt-1 flex items-start gap-2 md:gap-3">
              <div className="min-w-0 flex-1 overflow-hidden">
                <h1 className="min-w-0 text-lg font-semibold text-[var(--text-primary)] md:text-xl">
                  <InlineRename
                    value={doc.title}
                    editing={renamingTitle}
                    onStart={() => setRenamingTitle(true)}
                    onCancel={() => setRenamingTitle(false)}
                    onSave={async (title) => {
                      if (!id) return;
                      const updated = await updateDocument(id, { title });
                      setDoc((prev) =>
                        prev
                          ? {
                              ...prev,
                              title: updated.title,
                              updatedAt: updated.updatedAt,
                            }
                          : prev,
                      );
                      tapHaptic();
                      setRenamingTitle(false);
                    }}
                    displayClassName="block truncate text-lg font-semibold text-[var(--text-primary)] md:text-xl"
                    renameLabel="Renommer le document"
                    showIcon={!renamingTitle}
                  />
                </h1>
                {doc.title.trim() !== doc.originalFilename.trim() ? (
                  <p
                    className="mt-0.5 truncate text-xs text-[var(--text-tertiary)]"
                    title={doc.originalFilename}
                  >
                    {doc.originalFilename}
                  </p>
                ) : null}
              </div>
              {/* Desktop : trois icônes. Mobile : un ⋮ pour laisser le titre respirer. */}
              <div className="hidden shrink-0 gap-2 md:flex">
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
              <div className="shrink-0 md:hidden">
                <RowMenu
                  label={`Actions pour ${doc.title}`}
                  items={[
                    {
                      label: doc.favori
                        ? 'Retirer des favoris'
                        : 'Ajouter aux favoris',
                      icon: (
                        <Star
                          className={
                            doc.favori
                              ? 'h-4 w-4 shrink-0 fill-[var(--status-warning-accent)] text-[var(--status-warning-accent)]'
                              : 'h-4 w-4 shrink-0'
                          }
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      ),
                      onSelect: () => void onToggleFavori(),
                    },
                    {
                      label: 'Télécharger',
                      icon: (
                        <Download
                          className="h-4 w-4 shrink-0"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      ),
                      onSelect: () => void onDownload(),
                    },
                    {
                      label: 'Supprimer',
                      icon: (
                        <Trash2
                          className="h-4 w-4 shrink-0"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      ),
                      onSelect: () => setDeleting(true),
                      tone: 'danger',
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <nav
          aria-label="Fil d'Ariane"
          className="mb-4 text-sm text-[var(--text-tertiary)]"
        >
          <Link href="/documents" className="hover:text-[var(--text-brand)]">
            Documents
          </Link>
        </nav>
      )}

      <ContentReveal
        state={
          state === 'error' || (state === 'ready' && !doc) ? 'error' : state
        }
        loading={<DocumentDetailSkeleton />}
        readyClassName="ordo-fiche-enter"
        error={
          <p className="text-[var(--status-error)]" role="alert">
            {error ?? 'Document introuvable'}
          </p>
        }
      >
        {doc ? (
          <div
            className={`mx-auto flex w-full max-w-3xl flex-col gap-4 ${showEnBrefColumn ? 'xl:max-w-6xl' : ''}`}
          >
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--text-tertiary)]">
              {doc.title.trim() === doc.originalFilename.trim() ? (
                <>
                  <span
                    className="min-w-0 truncate"
                    title={doc.originalFilename}
                  >
                    {doc.originalFilename}
                  </span>
                  <span aria-hidden>·</span>
                </>
              ) : null}
              <span className="shrink-0">{fileKindLabel(doc.mimeType)}</span>
              <span aria-hidden>·</span>
              <ReadingStatusLabel status={doc.readingStatus} />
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
            {doc.rangement ? (
              <RangementBand
                rangement={doc.rangement}
                pending={rangementPending}
                error={rangementError}
                onAccept={() => void onAcceptRangement()}
                onChoose={() => void onChooseRangement()}
                onDismiss={() => void onDismissRangement()}
              />
            ) : null}

            {/* Mobile / tablette : En bref avant les actions métier. Desktop xl : colonne. */}
            {doc.notice ? (
              <aside className="xl:hidden">
                <DocumentNoticeBand
                  documentId={doc.id}
                  notice={doc.notice}
                  ignoringFactId={ignoringFactId}
                  onIgnore={(factId) => void onIgnoreFact(factId)}
                  ignoreError={ignoreError}
                  onRedescribe={() => void onRedescribe()}
                  redescribePending={redescribePending}
                  redescribeError={redescribeError}
                />
              </aside>
            ) : isReading ? (
              <aside className="xl:hidden">
                <DocumentReadingPrompt />
              </aside>
            ) : needsDescribe ? (
              <aside className="xl:hidden">
                <DocumentDescribePrompt
                  onDescribe={() => void onDescribe()}
                  pending={describePending}
                  error={describeError}
                />
              </aside>
            ) : null}

            <div
              role="group"
              aria-label="Actions sur ce document"
              className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
            >
              {doc.folderId == null && !doc.rangement ? (
                <button
                  type="button"
                  onClick={() => void onChooseRangement()}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] sm:w-auto"
                >
                  <FolderInput
                    aria-hidden
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                  />
                  Ranger dans un dossier…
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setDemarcheOpen(true)}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] sm:w-auto"
              >
                <Flag
                  aria-hidden
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                />
                Ajouter à une Démarche…
              </button>
              {doc.readingStatus === 'pret' && doc.notice ? (
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] sm:w-auto"
                >
                  <GitCompare
                    aria-hidden
                    className="h-4 w-4 shrink-0"
                    strokeWidth={1.75}
                  />
                  Comparer avec…
                </button>
              ) : null}
            </div>

            <div
              className={
                showEnBrefColumn
                  ? 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]'
                  : undefined
              }
            >
              <Suspense fallback={<DocumentSheetSkeleton />}>
                <DocumentPreview
                  documentId={doc.id}
                  mimeType={doc.mimeType}
                  title={doc.title}
                  alertes={alertes}
                />
              </Suspense>
              {doc.notice ? (
                <aside className="hidden xl:sticky xl:top-16 xl:block xl:self-start">
                  <DocumentNoticeBand
                    documentId={doc.id}
                    notice={doc.notice}
                    ignoringFactId={ignoringFactId}
                    onIgnore={(factId) => void onIgnoreFact(factId)}
                    ignoreError={ignoreError}
                    onRedescribe={() => void onRedescribe()}
                    redescribePending={redescribePending}
                    redescribeError={redescribeError}
                  />
                </aside>
              ) : isReading ? (
                <aside className="hidden xl:sticky xl:top-16 xl:block xl:self-start">
                  <DocumentReadingPrompt />
                </aside>
              ) : needsDescribe ? (
                <aside className="hidden xl:sticky xl:top-16 xl:block xl:self-start">
                  <DocumentDescribePrompt
                    onDescribe={() => void onDescribe()}
                    pending={describePending}
                    error={describeError}
                  />
                </aside>
              ) : null}
            </div>
          </div>
        ) : null}
      </ContentReveal>

      {doc ? (
        <>
          <AddToDemarchePicker
            open={demarcheOpen}
            documentId={doc.id}
            documentTitle={doc.title}
            onClose={() => setDemarcheOpen(false)}
            onOpenDemarche={(demarcheId) =>
              router.push(`/demarches/${demarcheId}`)
            }
          />
          <ComparePicker
            open={compareOpen}
            excludeId={doc.id}
            onClose={() => setCompareOpen(false)}
            onPick={(otherId) => {
              setCompareOpen(false);
              router.push(
                `/documents/${doc.id}/comparer?avec=${encodeURIComponent(otherId)}`,
              );
            }}
          />
        </>
      ) : null}

      {moving && doc ? (
        <DocumentLocationDialog
          mode="move"
          doc={doc}
          folders={folders}
          submitLabel={doc.folderId == null ? 'Ranger ici' : undefined}
          hint={
            doc.folderId == null
              ? 'Le document sera rangé uniquement ici.'
              : undefined
          }
          onClose={() => setMoving(false)}
          onDone={async () => {
            if (!id) return;
            setDoc(await getDocument(id));
          }}
        />
      ) : null}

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
    </>
  );
}
