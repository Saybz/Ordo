'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { Folder, FolderPlus, Search } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentsTable } from '@/components/documents/documents-table';
import { FolderNameDialog } from '@/components/folders/folder-dialogs';
import { AppShell } from '@/components/shell/app-shell';
import { listDocuments } from '@/lib/api/documents';
import { createFolder, listFolders } from '@/lib/api/folders';
import { useWhen } from '@/lib/use-when';

export default function DocumentsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [d, f] = await Promise.all([listDocuments(), listFolders()]);
      setDocs(d);
      setFolders(f.filter((x) => x.parentId == null));
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  useWhen(Boolean(user), load);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.originalFilename.toLowerCase().includes(q),
    );
  }, [docs, query]);

  const folderRows =
    folders.length > 0
      ? folders.map((f) => (
          <tr
            key={`folder-${f.id}`}
            className="border-b border-[var(--border-default)]"
          >
            <td className="px-5 py-3" colSpan={4}>
              <Link
                href={`/folders/${f.id}`}
                className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)] hover:text-[var(--text-brand)]"
              >
                <Folder
                  aria-hidden
                  className="h-4 w-4 text-[var(--icon-brand)]"
                  strokeWidth={1.75}
                />
                {f.name}
              </Link>
            </td>
          </tr>
        ))
      : null;

  return (
    <AppShell onRefresh={() => void load()}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold text-[var(--text-primary)]">
          Mes documents
        </h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
        >
          <FolderPlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          Créer un dossier
        </button>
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
            placeholder="Rechercher dans mes documents…"
            className="w-full bg-transparent outline-none focus:outline-none"
          />
        </label>
      </div>

      {state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : (
        <DocumentsTable
          documents={filtered}
          prefixRows={folderRows}
          emptyMessage="Aucun document. Importez-en un depuis la barre du haut."
        />
      )}

      <FolderNameDialog
        open={createOpen}
        title="Créer un dossier"
        submitLabel="Créer"
        onClose={() => setCreateOpen(false)}
        onSubmit={async (name) => {
          const created = await createFolder({ name, parentId: null });
          await load();
          router.push(`/folders/${created.id}`);
        }}
      />
    </AppShell>
  );
}
