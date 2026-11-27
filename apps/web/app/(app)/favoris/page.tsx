'use client';

import { useCallback, useMemo, useState } from 'react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentRowActions } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import { LibraryLayoutToggle } from '@/components/documents/library-layout-toggle';
import { LibrarySearchToolbar } from '@/components/documents/library-search-toolbar';
import { LibrarySelectionToggle } from '@/components/documents/library-selection-host';
import { LibraryViewControls } from '@/components/documents/library-view-controls';
import { useRegisterPageRefresh } from '@/components/shell/app-shell';
import { DocumentsTableSkeleton } from '@/components/ui/skeleton';
import { listDocuments } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import { documentLocationLabel } from '@/lib/folders-tree';
import { useLibraryLayout } from '@/lib/library-layout';
import {
  filterLibraryDocuments,
  sortLibraryDocuments,
  type LibraryDocFilter,
  type LibrarySort,
} from '@/lib/library-view';
import { pageMeasure } from '@/lib/page-measure';
import { useLibrarySelection } from '@/lib/use-library-selection';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';

export default function FavorisPage() {
  const { user } = useAuth();
  const selection = useLibrarySelection();
  const [docs, setDocs] = useState<DocumentSummary[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [query, setQuery] = useState('');
  const [docFilter, setDocFilter] = useState<LibraryDocFilter>('all');
  const [sort, setSort] = useState<LibrarySort>('updated_desc');
  const [layout, setLayout] = useLibraryLayout();
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [all, f] = await Promise.all([listDocuments(), listFolders()]);
      setDocs(all.filter((d) => d.favori));
      setFolders(f);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [all, f] = await Promise.all([listDocuments(), listFolders()]);
      setDocs(all.filter((d) => d.favori));
      setFolders(f);
    } catch {
      // garde l'état affiché
    }
  }, []);

  useWhen(Boolean(user), load);
  usePollWhile(
    docs.some((d) => d.readingStatus === 'en_analyse'),
    refreshQuiet,
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const byQuery = !q
      ? docs
      : docs.filter((d) => {
          const place = documentLocationLabel(
            folders,
            d.folderId,
          ).toLowerCase();
          return (
            d.title.toLowerCase().includes(q) ||
            d.originalFilename.toLowerCase().includes(q) ||
            place.includes(q)
          );
        });
    return sortLibraryDocuments(
      filterLibraryDocuments(byQuery, docFilter),
      sort,
    );
  }, [docs, folders, query, docFilter, sort]);

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });

  return (
    <div
      className={`${pageMeasure.library}${selection.active ? ' pb-28' : ''}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3 lg:mb-4">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Favoris
        </h1>
        <div className="hidden md:ml-auto md:flex md:items-center md:gap-2">
          <LibrarySelectionToggle selection={selection} />
          <LibraryLayoutToggle layout={layout} onChange={setLayout} />
        </div>
      </div>

      <LibrarySearchToolbar
        value={query}
        onChange={setQuery}
        placeholder="Rechercher dans les favoris…"
        trailing={
          <>
            <span className="md:hidden">
              <LibrarySelectionToggle selection={selection} />
            </span>
            <LibraryViewControls
              filter={docFilter}
              sort={sort}
              onFilterChange={setDocFilter}
              onSortChange={setSort}
              layout={layout}
              onLayoutChange={setLayout}
            />
          </>
        }
      />

      {state === 'loading' ? (
        <DocumentsTableSkeleton />
      ) : state === 'error' ? (
        <p className="text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : (
        <DocumentsTable
          layout={layout}
          selection={selection.tableSelection}
          documents={filtered}
          documentSubtitle={(d) => documentLocationLabel(folders, d.folderId)}
          emptyMessage={
            docs.length === 0
              ? 'Aucun document favori pour le moment.'
              : docFilter !== 'all'
                ? 'Aucun document pour ce filtre.'
                : 'Aucun résultat pour cette recherche.'
          }
          emptyAction={
            docs.length === 0
              ? { label: 'Mes documents', href: '/documents' }
              : undefined
          }
          onRenamed={refreshQuiet}
          renderDocumentActions={(doc, { startRename, ellipsis }) => (
            <DocumentRowActions
              doc={doc}
              folders={folders}
              onChanged={refreshQuiet}
              onRename={startRename}
              ellipsis={ellipsis}
            />
          )}
        />
      )}
    </div>
  );
}
