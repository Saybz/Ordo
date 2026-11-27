'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { FolderInput, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import type { FolderDetail, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentRowActions } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import {
  LibraryDndProvider,
  LibraryDropTarget,
} from '@/components/documents/library-dnd';
import { LibraryLayoutToggle } from '@/components/documents/library-layout-toggle';
import {
  LibrarySelectionHost,
  LibrarySelectionToggle,
} from '@/components/documents/library-selection-host';
import { LibrarySearchToolbar } from '@/components/documents/library-search-toolbar';
import { LibraryViewControls } from '@/components/documents/library-view-controls';
import { FolderRowActions } from '@/components/folders/folder-row-actions';
import { ImportButton } from '@/components/documents/import-button';
import {
  DeleteFolderDialog,
  FolderNameDialog,
  MoveFolderDialog,
} from '@/components/folders/folder-dialogs';
import { useRegisterPageRefresh } from '@/components/shell/app-shell';
import { RowMenu } from '@/components/ui/row-menu';
import { useToast } from '@/components/ui/toast-provider';
import { tapHaptic, warnHaptic } from '@/lib/haptic';
import { useLibraryLayout } from '@/lib/library-layout';
import { useLibrarySelection } from '@/lib/use-library-selection';
import {
  filterLibraryDocuments,
  foldersVisibleForFilter,
  sortLibraryDocuments,
  sortLibraryFolders,
  type LibraryDocFilter,
  type LibrarySort,
} from '@/lib/library-view';
import {
  DocumentsTableSkeleton,
  FolderTitleSkeleton,
  SkeletonBone,
} from '@/components/ui/skeleton';
import {
  createFolder,
  deleteFolder,
  getFolder,
  listFolders,
  updateFolder,
} from '@/lib/api/folders';
import {
  buildFolderAncestors,
  documentLocationLabel,
} from '@/lib/folders-tree';
import { pageMeasure } from '@/lib/page-measure';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

export default function FolderDetailPage() {
  const { id } = useParams<{ id: string }>();
  if (!id) return null;
  /** Remount sur changement d’id : pas de titre/liste stale. */
  return <FolderDetailContent key={id} id={id} />;
}

function FolderDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const [folder, setFolder] = useState<FolderDetail | null>(null);
  const [allFolders, setAllFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState('');
  const [docFilter, setDocFilter] = useState<LibraryDocFilter>('all');
  const [sort, setSort] = useState<LibrarySort>('updated_desc');
  /** Mémoire module + localStorage : pas de flash liste au changement de dossier. */
  const [layout, setLayout] = useLibraryLayout();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [createChildOpen, setCreateChildOpen] = useState(false);
  const selection = useLibrarySelection();
  const tableSelection = {
    active: selection.active,
    selectedIds: selection.selected,
    onToggle: selection.toggle,
    onLongPressEnter: selection.enter,
  };

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    setError(null);
    try {
      const [detail, flat] = await Promise.all([getFolder(id), listFolders()]);
      setFolder(detail);
      setAllFolders(flat);
      setState('ready');
    } catch (err) {
      setFolder(null);
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [id]);

  const refreshQuiet = useCallback(async () => {
    if (!id) return;
    try {
      const [detail, flat] = await Promise.all([getFolder(id), listFolders()]);
      setFolder(detail);
      setAllFolders(flat);
      setState('ready');
    } catch {
      // garde l'état affiché
    }
  }, [id]);

  useWhen(Boolean(user) && Boolean(id), load);
  usePollWhile(
    Boolean(folder?.documents.some((d) => d.readingStatus === 'en_analyse')),
    refreshQuiet,
  );

  const ancestors = useMemo(
    () => (folder ? buildFolderAncestors(allFolders, folder.id) : []),
    [allFolders, folder],
  );

  const filteredChildren = useMemo(() => {
    if (!folder || !foldersVisibleForFilter(docFilter)) return [];
    const q = query.trim().toLowerCase();
    const matched = !q
      ? folder.children
      : folder.children.filter((c) => c.name.toLowerCase().includes(q));
    return sortLibraryFolders(matched, sort);
  }, [folder, query, docFilter, sort]);

  const filteredDocs = useMemo(() => {
    if (!folder) return [];
    const q = query.trim().toLowerCase();
    const matched = !q
      ? folder.documents
      : folder.documents.filter(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.originalFilename.toLowerCase().includes(q),
        );
    return sortLibraryDocuments(
      filterLibraryDocuments(matched, docFilter),
      sort,
    );
  }, [folder, query, docFilter, sort]);

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  const ready = state === 'ready' && folder != null;

  return (
    <div
      className={`${pageMeasure.library}${selection.active ? ' pb-28' : ''}`}
    >
      <LibraryDndProvider
        allFolders={allFolders}
        onMoved={refreshQuiet}
        enabled={!selection.active}
      >
        {/* Fil : « Documents » toujours réel ; le reste skeleton tant que les noms manquent. */}
        <nav
          aria-label="Fil d'Ariane"
          className="mb-3 text-sm text-[var(--text-tertiary)]"
        >
          <LibraryDropTarget data={{ kind: 'root' }}>
            <Link
              href="/documents"
              className="hover:text-[var(--text-brand)]"
              draggable={false}
            >
              Documents
            </Link>
          </LibraryDropTarget>
          {ready ? (
            <>
              {ancestors.map((a) => (
                <span key={a.id}>
                  {' '}
                  /{' '}
                  <LibraryDropTarget data={{ kind: 'folder', folderId: a.id }}>
                    <Link
                      href={`/folders/${a.id}`}
                      className="hover:text-[var(--text-brand)]"
                      draggable={false}
                    >
                      {a.name}
                    </Link>
                  </LibraryDropTarget>
                </span>
              ))}
              <span>
                {' '}
                /{' '}
                <span className="text-[var(--text-secondary)]">
                  {folder.name}
                </span>
              </span>
            </>
          ) : state === 'error' ? null : (
            <span
              className="ml-1.5 inline-flex items-center gap-1.5"
              aria-hidden
            >
              <span>/</span>
              <SkeletonBone className="h-3.5 w-20 rounded" />
              <span>/</span>
              <SkeletonBone className="h-3.5 w-16 rounded" />
            </span>
          )}
        </nav>

        {/* Titre + actions stables toujours montés (pas de gate loading). */}
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 lg:mb-6">
          {ready ? (
            <h1 className="min-w-0 text-2xl font-semibold text-[var(--text-primary)] md:text-3xl">
              {folder.name}
            </h1>
          ) : state === 'error' ? (
            <h1 className="text-2xl font-semibold text-[var(--text-primary)] md:text-3xl">
              Dossier
            </h1>
          ) : (
            <FolderTitleSkeleton />
          )}

          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
            {id && user?.role !== 'demo' ? (
              <ImportButton
                folderId={id}
                variant="secondary"
                onUploaded={() => void refreshQuiet()}
              />
            ) : null}
            <button
              type="button"
              onClick={() => setCreateChildOpen(true)}
              disabled={!id}
              aria-label="Créer un dossier"
              title="Créer un dossier"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-60 md:h-auto md:w-auto md:gap-2 md:px-3 md:py-2.5 md:text-sm md:font-medium md:text-[var(--text-secondary)]"
            >
              <FolderPlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              <span className="hidden md:inline">Créer un dossier</span>
            </button>
            <div className="ml-auto flex shrink-0 items-center gap-2 sm:ml-0">
              <LibrarySelectionToggle selection={selection} />
              <LibraryLayoutToggle layout={layout} onChange={setLayout} />
            </div>
            {ready ? (
              <>
                <div className="hidden gap-2 md:flex">
                  <button
                    type="button"
                    onClick={() => setRenameOpen(true)}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
                  >
                    Renommer
                  </button>
                  <button
                    type="button"
                    onClick={() => setMoveOpen(true)}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
                  >
                    Déplacer
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="rounded-xl border border-[var(--status-error)] px-3 py-2.5 text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]"
                  >
                    Supprimer
                  </button>
                </div>
                <RowMenu
                  label={`Actions du dossier ${folder.name}`}
                  items={[
                    {
                      label: 'Renommer',
                      icon: <Pencil className="h-4 w-4 shrink-0" aria-hidden />,
                      onSelect: () => setRenameOpen(true),
                    },
                    {
                      label: 'Déplacer vers…',
                      icon: (
                        <FolderInput className="h-4 w-4 shrink-0" aria-hidden />
                      ),
                      onSelect: () => setMoveOpen(true),
                    },
                    {
                      label: 'Supprimer',
                      icon: <Trash2 className="h-4 w-4 shrink-0" aria-hidden />,
                      onSelect: () => setDeleteOpen(true),
                      tone: 'danger',
                    },
                  ]}
                  className="md:hidden"
                />
              </>
            ) : null}
          </div>
        </div>

        <LibrarySearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Rechercher dans ce dossier…"
          trailing={
            <LibraryViewControls
              filter={docFilter}
              sort={sort}
              onFilterChange={setDocFilter}
              onSortChange={setSort}
            />
          }
        />

        {state === 'loading' ? (
          <DocumentsTableSkeleton />
        ) : state === 'error' || !folder ? (
          <p className="text-[var(--status-error)]" role="alert">
            {error ?? 'Dossier introuvable'}{' '}
            <button
              type="button"
              className="underline"
              onClick={() => void load()}
            >
              Réessayer
            </button>
          </p>
        ) : (
          <DocumentsTable
            layout={layout}
            folders={filteredChildren}
            documents={filteredDocs}
            selection={tableSelection}
            emptyMessage={
              folder.children.length === 0 && folder.documents.length === 0
                ? 'Ce dossier est vide. Importez un fichier ou déplacez-y un document.'
                : docFilter !== 'all'
                  ? 'Aucun document pour ce filtre.'
                  : 'Aucun résultat pour cette recherche.'
            }
            onRenamed={load}
            renderFolderActions={(f, { startRename, ellipsis }) => (
              <FolderRowActions
                folder={f}
                allFolders={allFolders}
                onChanged={load}
                onRename={startRename}
                ellipsis={ellipsis}
              />
            )}
            renderDocumentActions={(doc, { startRename, ellipsis }) => (
              <DocumentRowActions
                doc={doc}
                folders={allFolders}
                onChanged={load}
                onRename={startRename}
                ellipsis={ellipsis}
              />
            )}
          />
        )}
      </LibraryDndProvider>

      <LibrarySelectionHost
        selection={selection}
        documents={filteredDocs}
        folders={allFolders}
        onChanged={refreshQuiet}
      />

      {id ? (
        <FolderNameDialog
          open={createChildOpen}
          title="Créer un dossier"
          submitLabel="Créer"
          onClose={() => setCreateChildOpen(false)}
          onSubmit={async (name) => {
            const created = await createFolder({ name, parentId: id });
            router.push(`/folders/${created.id}`);
          }}
        />
      ) : null}

      {folder ? (
        <>
          <FolderNameDialog
            open={renameOpen}
            title="Renommer le dossier"
            initialName={folder.name}
            submitLabel="Enregistrer"
            onClose={() => setRenameOpen(false)}
            onSubmit={async (name) => {
              await updateFolder(folder.id, { name });
              await load();
            }}
          />

          <MoveFolderDialog
            open={moveOpen}
            folderId={folder.id}
            currentParentId={folder.parentId}
            allFolders={allFolders}
            onClose={() => setMoveOpen(false)}
            onSubmit={async (parentId) => {
              await updateFolder(folder.id, { parentId });
              tapHaptic();
              toast({
                message: `Dossier « ${folder.name} » déplacé vers ${documentLocationLabel(allFolders, parentId)}`,
              });
              await load();
            }}
          />

          <DeleteFolderDialog
            open={deleteOpen}
            folderName={folder.name}
            onClose={() => setDeleteOpen(false)}
            onConfirm={async () => {
              const parentId = folder.parentId;
              const name = folder.name;
              await deleteFolder(folder.id);
              warnHaptic();
              toast({
                message: `Dossier « ${name} » supprimé · documents en Corbeille`,
              });
              router.push(
                parentId != null ? `/folders/${parentId}` : '/documents',
              );
            }}
          />
        </>
      ) : null}
    </div>
  );
}
