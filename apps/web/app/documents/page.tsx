'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useMemo, useState } from 'react';
import { FolderPlus, Search } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentRowActions } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import { FolderRowActions } from '@/components/folders/folder-row-actions';
import { FolderNameDialog } from '@/components/folders/folder-dialogs';
import { AppShell } from '@/components/shell/app-shell';
import { SearchExcerpts } from '@/components/documents/search-excerpts';
import { listDocuments } from '@/lib/api/documents';
import { createFolder, listFolders } from '@/lib/api/folders';
import { foldersMatching } from '@/lib/document-search';
import { documentLocationLabel } from '@/lib/folders-tree';
import { useDocumentSearch } from '@/lib/use-document-search';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

export default function DocumentsPage() {
  return (
    <Suspense>
      <DocumentsContent />
    </Suspense>
  );
}

function DocumentsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAuth();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [allFolders, setAllFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [d, f] = await Promise.all([
        listDocuments({ location: 'root' }),
        listFolders(),
      ]);
      setDocs(d);
      setAllFolders(f);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [d, f] = await Promise.all([
        listDocuments({ location: 'root' }),
        listFolders(),
      ]);
      setDocs(d);
      setAllFolders(f);
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    docs.some((d) => d.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  const filteredFolders = useMemo(() => {
    const rootFolders = allFolders.filter((f) => f.parentId == null);
    const q = query.trim().toLowerCase();
    if (!q) return rootFolders;
    return rootFolders.filter((f) => f.name.toLowerCase().includes(q));
  }, [allFolders, query]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.originalFilename.toLowerCase().includes(q),
    );
  }, [docs, query]);

  const { search, refresh: refreshSearch } = useDocumentSearch(query);
  const searchFolders = useMemo(
    () =>
      search.status === 'idle' ? [] : foldersMatching(allFolders, search.term),
    [allFolders, search],
  );
  const pagesById = useMemo(
    () =>
      new Map(
        search.status === 'ready'
          ? search.results.map((r) => [r.id, r.pages])
          : [],
      ),
    [search],
  );
  const afterChange = useCallback(async () => {
    await load();
    refreshSearch();
  }, [load, refreshSearch]);

  return (
    <AppShell onRefresh={() => void refreshQuiet()}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold md:text-3xl text-[var(--text-primary)]">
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

      {search.status !== 'idle' ? (
        <section aria-live="polite">
          <p className="mb-3 text-sm text-[var(--text-secondary)]">
            {search.status === 'ready' &&
            search.results.some((result) => result.byMeaning)
              ? `Aucun mot en commun avec « ${search.term} ». Documents les plus proches.`
              : `Résultats pour « ${search.term} » dans toute la bibliothèque, texte des documents compris.`}
          </p>
          {search.status === 'loading' ? (
            <p className="text-[var(--text-tertiary)]">Recherche…</p>
          ) : search.status === 'error' ? (
            <p className="text-[var(--status-error)]" role="alert">
              {search.message}
            </p>
          ) : (
            <DocumentsTable
              folders={searchFolders}
              documents={search.results}
              emptyMessage={`Aucun résultat pour « ${search.term} ».`}
              documentSubtitle={(d) =>
                documentLocationLabel(allFolders, d.folderId)
              }
              renderDocumentDetails={(d) => (
                <SearchExcerpts
                  documentId={d.id}
                  pages={pagesById.get(d.id) ?? []}
                />
              )}
              renderFolderActions={(f) => (
                <FolderRowActions
                  folder={f}
                  allFolders={allFolders}
                  onChanged={afterChange}
                />
              )}
              renderDocumentActions={(doc) => (
                <DocumentRowActions
                  doc={doc}
                  folders={allFolders}
                  onChanged={afterChange}
                />
              )}
            />
          )}
        </section>
      ) : state === 'loading' ? (
        <p className="text-[var(--text-tertiary)]">Chargement…</p>
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : (
        <DocumentsTable
          folders={filteredFolders}
          documents={filteredDocs}
          emptyMessage="Aucun document. Importez-en un depuis la barre du haut."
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
