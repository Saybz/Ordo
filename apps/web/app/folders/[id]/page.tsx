'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { File as FileIcon, Folder, FolderPlus } from 'lucide-react';
import type { FolderDetail, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import {
  DeleteFolderDialog,
  FolderNameDialog,
  MoveFolderDialog,
} from '@/components/folders/folder-dialogs';
import { AppShell } from '@/components/shell/app-shell';
import {
  createFolder,
  deleteFolder,
  getFolder,
  listFolders,
  updateFolder,
} from '@/lib/api/folders';
import { useWhen } from '@/lib/use-when';

export default function FolderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [folder, setFolder] = useState<FolderDetail | null>(null);
  const [allFolders, setAllFolders] = useState<FolderSummary[]>([]);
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

  useWhen(Boolean(user), load);

  const parentHref =
    folder?.parentId != null ? `/folders/${folder.parentId}` : '/documents';

  return (
    <AppShell onRefresh={() => void load()}>
      <p className="mb-4 text-sm text-[var(--text-tertiary)]">
        <Link href="/documents" className="hover:text-[var(--text-brand)]">
          Documents
        </Link>
        {folder?.parentId != null ? (
          <>
            {' '}
            /{' '}
            <Link href={parentHref} className="hover:text-[var(--text-brand)]">
              …
            </Link>
          </>
        ) : null}
        {folder ? ` / ${folder.name}` : null}
      </p>

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' || !folder ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error ?? 'Dossier introuvable'}
        </p>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-3xl font-semibold text-[var(--text-primary)]">
              {folder.name}
            </h1>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCreateChildOpen(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
              >
                <FolderPlus
                  className="h-4 w-4"
                  strokeWidth={1.75}
                  aria-hidden
                />
                Sous-dossier
              </button>
              <button
                type="button"
                onClick={() => setRenameOpen(true)}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
              >
                Renommer
              </button>
              <button
                type="button"
                onClick={() => setMoveOpen(true)}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
              >
                Déplacer
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="rounded-xl border border-[var(--status-error)] px-3 py-2 text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]"
              >
                Supprimer
              </button>
            </div>
          </div>

          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
              Sous-dossiers
            </h2>
            {folder.children.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">Aucun</p>
            ) : (
              <ul className="space-y-2">
                {folder.children.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/folders/${c.id}`}
                      className="inline-flex items-center gap-2 text-[var(--text-brand)]"
                    >
                      <Folder
                        aria-hidden
                        className="h-4 w-4"
                        strokeWidth={1.75}
                      />
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold text-[var(--text-secondary)]">
              Documents
            </h2>
            {folder.documents.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">
                Aucun document lié directement à ce dossier.
              </p>
            ) : (
              <ul className="space-y-2">
                {folder.documents.map((d) => (
                  <li key={d.id}>
                    <Link
                      href={`/documents/${d.id}`}
                      className="inline-flex items-center gap-3 text-[var(--text-primary)] hover:text-[var(--text-brand)]"
                    >
                      <span
                        aria-hidden
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--status-success-subtle)]"
                      >
                        <FileIcon
                          className="h-4 w-4 text-[var(--icon-brand)]"
                          strokeWidth={1.75}
                        />
                      </span>
                      {d.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <FolderNameDialog
            open={createChildOpen}
            title="Créer un sous-dossier"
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
