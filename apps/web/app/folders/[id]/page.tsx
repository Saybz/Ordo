'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { FolderInput, FolderPlus, Pencil, Search, Trash2 } from 'lucide-react';
import type { FolderDetail, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentRowActions } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import { FolderRowActions } from '@/components/folders/folder-row-actions';
import { ImportButton } from '@/components/documents/import-button';
import {
  DeleteFolderDialog,
  FolderNameDialog,
  MoveFolderDialog,
} from '@/components/folders/folder-dialogs';
import { AppShell } from '@/components/shell/app-shell';
import { RowMenu } from '@/components/ui/row-menu';
import {
  createFolder,
  deleteFolder,
  getFolder,
  listFolders,
  updateFolder,
} from '@/lib/api/folders';
import { buildFolderAncestors } from '@/lib/folders-tree';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import { PageLoader } from '@/components/ui/ordo-loader';

export default function FolderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [folder, setFolder] = useState<FolderDetail | null>(null);
  const [allFolders, setAllFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [createChildOpen, setCreateChildOpen] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    try {
      const [detail, flat] = await Promise.all([getFolder(id), listFolders()]);
      setFolder(detail);
      setAllFolders(flat);
      setState('ready');
    } catch (err) {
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
    } catch {
      // garde l'état affiché
    }
  }, [id]);

  useWhen(Boolean(user), load);
  usePollWhile(
    Boolean(folder?.documents.some((d) => d.readingStatus === 'en_analyse')),
    refreshQuiet,
  );

  const ancestors = useMemo(
    () => (folder ? buildFolderAncestors(allFolders, folder.id) : []),
    [allFolders, folder],
  );

  const filteredChildren = useMemo(() => {
    if (!folder) return [];
    const q = query.trim().toLowerCase();
    if (!q) return folder.children;
    return folder.children.filter((c) => c.name.toLowerCase().includes(q));
  }, [folder, query]);

  const filteredDocs = useMemo(() => {
    if (!folder) return [];
    const q = query.trim().toLowerCase();
    if (!q) return folder.documents;
    return folder.documents.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.originalFilename.toLowerCase().includes(q),
    );
  }, [folder, query]);

  return (
    <AppShell onRefresh={() => void refreshQuiet()}>
      {state === 'loading' ? (
        <PageLoader />
      ) : state === 'error' || !folder ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error ?? 'Dossier introuvable'}
        </p>
      ) : (
        <>
          <nav
            aria-label="Fil d'Ariane"
            className="mb-3 text-sm text-[var(--text-tertiary)]"
          >
            <Link href="/documents" className="hover:text-[var(--text-brand)]">
              Documents
            </Link>
            {ancestors.map((a) => (
              <span key={a.id}>
                {' '}
                /{' '}
                <Link
                  href={`/folders/${a.id}`}
                  className="hover:text-[var(--text-brand)]"
                >
                  {a.name}
                </Link>
              </span>
            ))}
            <span>
              {' '}
              /{' '}
              <span className="text-[var(--text-secondary)]">
                {folder.name}
              </span>
            </span>
          </nav>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold md:text-3xl text-[var(--text-primary)]">
              {folder.name}
            </h1>
            <div className="flex flex-wrap gap-2">
              <ImportButton
                folderId={folder.id}
                variant="secondary"
                onUploaded={() => void refreshQuiet()}
              />
              <button
                type="button"
                onClick={() => setCreateChildOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
              >
                <FolderPlus
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Créer un dossier
              </button>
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
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-3">
            <label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm">
              <Search
                aria-hidden
                className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                strokeWidth={1.75}
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher dans ce dossier…"
                className="w-full bg-transparent outline-none focus:outline-none"
              />
            </label>
          </div>

          <DocumentsTable
            folders={filteredChildren}
            documents={filteredDocs}
            emptyMessage={
              folder.children.length === 0 && folder.documents.length === 0
                ? 'Ce dossier est vide. Importez un fichier ou déplacez-y un document.'
                : 'Aucun résultat pour cette recherche.'
            }
            renderFolderActions={(f) => (
              <FolderRowActions
                folder={f}
                allFolders={allFolders}
                onChanged={load}
              />
            )}
            renderDocumentActions={(doc) => (
              <DocumentRowActions
                doc={doc}
                folders={allFolders}
                onChanged={load}
              />
            )}
          />

          <FolderNameDialog
            open={createChildOpen}
            title="Créer un dossier"
            submitLabel="Créer"
            onClose={() => setCreateChildOpen(false)}
            onSubmit={async (name) => {
              const created = await createFolder({ name, parentId: folder.id });
              router.push(`/folders/${created.id}`);
            }}
          />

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
              await load();
            }}
          />

          <DeleteFolderDialog
            open={deleteOpen}
            folderName={folder.name}
            onClose={() => setDeleteOpen(false)}
            onConfirm={async () => {
              const parentId = folder.parentId;
              await deleteFolder(folder.id);
              router.push(
                parentId != null ? `/folders/${parentId}` : '/documents',
              );
            }}
          />
        </>
      )}
    </AppShell>
  );
}
