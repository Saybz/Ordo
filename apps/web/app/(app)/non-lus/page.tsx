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
import { listNonLus } from '@/lib/api/documents';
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

export default function NonLusPage() {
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
      const [d, f] = await Promise.all([listNonLus(), listFolders()]);
      setDocs(d);
      setFolders(f);
      setState('ready');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, []);

  const refreshQuiet = useCallback(async () => {
    try {
      const [d, f] = await Promise.all([listNonLus(), listFolders()]);
      setDocs(d);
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
      <div className="mb-2 flex items-center justify-between gap-3">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Non lus
        </h1>
        <div className="hidden md:ml-auto md:flex md:items-center md:gap-2">
          <LibrarySelectionToggle selection={selection} />
          <LibraryLayoutToggle layout={layout} onChange={setLayout} />
        </div>
      </div>
      <p className="mb-6 text-sm text-[var(--text-secondary)]">
        Documents dont la fiche n&apos;a pas encore été ouverte, quel que soit
        leur dossier.
      </p>

      <LibrarySearchToolbar
        value={query}
        onChange={setQuery}
        placeholder="Rechercher dans les non lus…"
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
              ? 'Aucun document non lu.'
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
