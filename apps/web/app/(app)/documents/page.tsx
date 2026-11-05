'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { FolderPlus, Search } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { DocumentRowActions } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import { LibraryDndProvider } from '@/components/documents/library-dnd';
import { LibraryLayoutToggle } from '@/components/documents/library-layout-toggle';
import { LibraryViewControls } from '@/components/documents/library-view-controls';
import { FolderRowActions } from '@/components/folders/folder-row-actions';
import { FolderNameDialog } from '@/components/folders/folder-dialogs';
import { useRegisterPageRefresh } from '@/components/shell/app-shell';
import { SearchExcerpts } from '@/components/documents/search-excerpts';
import { ProposeRangementResultDialog } from '@/components/documents/propose-rangement-result-dialog';
import {
  listARanger,
  listDocuments,
  listSansNotice,
  listSansRangement,
  rattraperNotices,
  rattraperRangements,
} from '@/lib/api/documents';
import { createFolder, listFolders } from '@/lib/api/folders';
import { foldersMatching } from '@/lib/document-search';
import { documentLocationLabel } from '@/lib/folders-tree';
import { useLibraryLayout } from '@/lib/library-layout';
import {
  filterLibraryDocuments,
  foldersVisibleForFilter,
  sortLibraryDocuments,
  sortLibraryFolders,
  type LibraryDocFilter,
  type LibrarySort,
} from '@/lib/library-view';
import {
  buildProposeRangementResult,
  type ProposeRangementResult,
  type ProposeSnapshotItem,
} from '@/lib/propose-rangement-result';
import { useDocumentSearch } from '@/lib/use-document-search';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import { DocumentsTableSkeleton } from '@/components/ui/skeleton';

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
  const [docFilter, setDocFilter] = useState<LibraryDocFilter>('all');
  const [sort, setSort] = useState<LibrarySort>('updated_desc');
  const [layout, setLayout] = useLibraryLayout();
  const [sansNoticeCount, setSansNoticeCount] = useState(0);
  const [describeAllPending, setDescribeAllPending] = useState(false);
  const [describeAllError, setDescribeAllError] = useState<string | null>(null);
  const describeAllStarted = useRef<number | null>(null);
  const describeAllSeen = useRef<{ count: number; at: number } | null>(null);
  const [sansRangementCount, setSansRangementCount] = useState(0);
  const [proposeAllPending, setProposeAllPending] = useState(false);
  const [proposeAllError, setProposeAllError] = useState<string | null>(null);
  const [proposeResult, setProposeResult] =
    useState<ProposeRangementResult | null>(null);
  const proposeAllStarted = useRef<number | null>(null);
  const proposeAllSeen = useRef<{ count: number; at: number } | null>(null);
  const proposeSnapshot = useRef<ProposeSnapshotItem[] | null>(null);

  const refreshSansNotice = useCallback(async () => {
    try {
      const pending = await listSansNotice();
      setSansNoticeCount(pending.length);
      if (describeAllStarted.current == null) return;
      if (pending.length === 0) {
        setDescribeAllPending(false);
        describeAllStarted.current = null;
        describeAllSeen.current = null;
        return;
      }
      const now = Date.now();
      const seen = describeAllSeen.current;
      if (!seen || seen.count !== pending.length) {
        describeAllSeen.current = { count: pending.length, at: now };
        return;
      }
      if (now - seen.at < 30_000) return;
      setDescribeAllPending(false);
      describeAllStarted.current = null;
      describeAllSeen.current = null;
      setDescribeAllError(
        pending.length === 1
          ? "Ordo n'a pas pu décrire 1 document."
          : `Ordo n'a pas pu décrire ${pending.length} documents.`,
      );
    } catch {
      // garde le compteur affiché
    }
  }, []);

  const finishProposeBatch = useCallback(async () => {
    const snapshot = proposeSnapshot.current ?? [];
    proposeAllStarted.current = null;
    proposeAllSeen.current = null;
    proposeSnapshot.current = null;
    setProposeAllPending(false);
    setProposeAllError(null);
    try {
      const [aRanger, pending, rootDocs] = await Promise.all([
        listARanger(),
        listSansRangement(),
        listDocuments({ location: 'root' }),
      ]);
      setSansRangementCount(pending.length);
      setDocs(rootDocs);
      const result = buildProposeRangementResult(
        snapshot,
        aRanger,
        pending.map((doc) => doc.id),
      );
      if (result.proposed.length > 0 || result.failed.length > 0) {
        setProposeResult(result);
      }
      if (result.proposed.length > 0) {
        setDocFilter('a_ranger');
      }
    } catch (err) {
      setProposeAllError(
        err instanceof Error ? err.message : 'Bilan impossible',
      );
    }
  }, []);

  const refreshSansRangement = useCallback(async () => {
    try {
      const pending = await listSansRangement();
      setSansRangementCount(pending.length);
      if (proposeAllStarted.current == null) return;
      setDocs(await listDocuments({ location: 'root' }));
      if (pending.length === 0) {
        await finishProposeBatch();
        return;
      }
      const now = Date.now();
      const seen = proposeAllSeen.current;
      if (!seen || seen.count !== pending.length) {
        proposeAllSeen.current = { count: pending.length, at: now };
        return;
      }
      if (now - seen.at < 30_000) return;
      await finishProposeBatch();
    } catch {
      // garde le compteur affiché
    }
  }, [finishProposeBatch]);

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
      void refreshSansNotice();
      void refreshSansRangement();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [refreshSansNotice, refreshSansRangement]);

  const refreshQuiet = useCallback(async () => {
    try {
      const [d, f] = await Promise.all([
        listDocuments({ location: 'root' }),
        listFolders(),
      ]);
      setDocs(d);
      setAllFolders(f);
      await refreshSansNotice();
      await refreshSansRangement();
    } catch {
      // garde l'état affiché
    }
  }, [refreshSansNotice, refreshSansRangement]);

  useWhen(Boolean(user), load);
  usePollWhile(
    docs.some((d) => d.readingStatus === 'en_analyse'),
    refreshQuiet,
  );
  usePollWhile(describeAllPending && sansNoticeCount > 0, refreshSansNotice);
  usePollWhile(
    proposeAllPending && sansRangementCount > 0,
    refreshSansRangement,
  );

  async function onDescribeAll() {
    if (describeAllPending || sansNoticeCount === 0) return;
    setDescribeAllPending(true);
    setDescribeAllError(null);
    describeAllStarted.current = Date.now();
    describeAllSeen.current = null;
    try {
      const result = await rattraperNotices();
      if (result.started === 0) setDescribeAllPending(false);
      void refreshSansNotice();
    } catch (err) {
      setDescribeAllPending(false);
      setDescribeAllError(
        err instanceof Error ? err.message : 'Rattrapage impossible',
      );
    }
  }

  async function onProposeAll() {
    if (proposeAllPending || sansRangementCount === 0) return;
    setProposeAllPending(true);
    setProposeAllError(null);
    setProposeResult(null);
    proposeAllSeen.current = null;
    try {
      const eligible = await listSansRangement();
      proposeSnapshot.current = eligible.map((doc) => ({
        id: doc.id,
        title: doc.title,
      }));
      setSansRangementCount(eligible.length);
      if (eligible.length === 0) {
        setProposeAllPending(false);
        proposeSnapshot.current = null;
        return;
      }
      proposeAllStarted.current = Date.now();
      const result = await rattraperRangements();
      if (result.started === 0) {
        await finishProposeBatch();
        return;
      }
      void refreshSansRangement();
    } catch (err) {
      proposeAllStarted.current = null;
      proposeAllSeen.current = null;
      proposeSnapshot.current = null;
      setProposeAllPending(false);
      setProposeAllError(
        err instanceof Error ? err.message : 'Rattrapage impossible',
      );
    }
  }

  const filteredFolders = useMemo(() => {
    if (!foldersVisibleForFilter(docFilter)) return [];
    const rootFolders = allFolders.filter((f) => f.parentId == null);
    const q = query.trim().toLowerCase();
    const matched = !q
      ? rootFolders
      : rootFolders.filter((f) => f.name.toLowerCase().includes(q));
    return sortLibraryFolders(matched, sort);
  }, [allFolders, query, docFilter, sort]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matched = !q
      ? docs
      : docs.filter(
          (d) =>
            d.title.toLowerCase().includes(q) ||
            d.originalFilename.toLowerCase().includes(q),
        );
    return sortLibraryDocuments(
      filterLibraryDocuments(matched, docFilter),
      sort,
    );
  }, [docs, query, docFilter, sort]);

  const { search, refresh: refreshSearch } = useDocumentSearch(query);
  const searchFolders = useMemo(() => {
    if (search.status === 'idle' || !foldersVisibleForFilter(docFilter)) {
      return [];
    }
    return sortLibraryFolders(foldersMatching(allFolders, search.term), sort);
  }, [allFolders, search, docFilter, sort]);
  const searchDocs = useMemo(() => {
    if (search.status !== 'ready') return [];
    return sortLibraryDocuments(
      filterLibraryDocuments(search.results, docFilter),
      sort,
    );
  }, [search, docFilter, sort]);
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

  useRegisterPageRefresh(() => {
    void refreshQuiet();
  });
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 lg:mb-6 lg:gap-4">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Mes documents
        </h1>
        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
          {sansNoticeCount > 0 ? (
            <button
              type="button"
              onClick={() => void onDescribeAll()}
              disabled={describeAllPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <OrdoMark
                size={16}
                className={
                  describeAllPending
                    ? 'animate-pulse text-[var(--action-primary)]'
                    : undefined
                }
              />
              {describeAllPending
                ? 'Description en cours…'
                : sansNoticeCount === 1
                  ? 'Décrire 1 document'
                  : `Décrire ${sansNoticeCount} documents`}
            </button>
          ) : null}
          {sansRangementCount > 0 ? (
            <button
              type="button"
              onClick={() => void onProposeAll()}
              disabled={proposeAllPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <OrdoMark
                size={16}
                className={
                  proposeAllPending
                    ? 'animate-pulse text-[var(--action-primary)]'
                    : undefined
                }
              />
              {proposeAllPending
                ? 'Proposition en cours…'
                : sansRangementCount === 1
                  ? 'Proposer un dossier'
                  : `Proposer un dossier pour ${sansRangementCount} documents`}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
          >
            <FolderPlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Créer un dossier
          </button>
          <div className="ml-auto shrink-0">
            <LibraryLayoutToggle layout={layout} onChange={setLayout} />
          </div>
        </div>
      </div>
      {describeAllError ? (
        <p className="mb-4 text-sm text-[var(--status-error)]" role="alert">
          {describeAllError}
        </p>
      ) : null}
      {proposeAllError ? (
        <p className="mb-4 text-sm text-[var(--status-error)]" role="alert">
          {proposeAllError}
        </p>
      ) : null}
      {proposeResult ? (
        <ProposeRangementResultDialog
          result={proposeResult}
          onClose={() => setProposeResult(null)}
        />
      ) : null}

      <div className="mb-4 flex flex-col gap-2 lg:mb-6 lg:flex-row lg:items-center lg:gap-3">
        <div className="flex min-w-0 items-center gap-2 lg:contents">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm lg:w-80 lg:max-w-sm lg:flex-none lg:shrink-0">
            <Search
              aria-hidden
              className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
              strokeWidth={1.75}
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher dans mes documents…"
              className="w-full min-w-0 bg-transparent outline-none focus:outline-none"
            />
          </label>
          <LibraryViewControls
            filter={docFilter}
            sort={sort}
            onFilterChange={setDocFilter}
            onSortChange={setSort}
          />
        </div>
      </div>

      <LibraryDndProvider allFolders={allFolders} onMoved={afterChange}>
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
                layout={layout}
                folders={searchFolders}
                documents={searchDocs}
                emptyMessage={
                  docFilter === 'all'
                    ? `Aucun résultat pour « ${search.term} ».`
                    : `Aucun résultat pour « ${search.term} » avec ce filtre.`
                }
                documentSubtitle={(d) =>
                  documentLocationLabel(allFolders, d.folderId)
                }
                renderDocumentDetails={(d) => (
                  <SearchExcerpts
                    documentId={d.id}
                    pages={pagesById.get(d.id) ?? []}
                  />
                )}
                onRenamed={afterChange}
                renderFolderActions={(f, { startRename, ellipsis }) => (
                  <FolderRowActions
                    folder={f}
                    allFolders={allFolders}
                    onChanged={afterChange}
                    onRename={startRename}
                    ellipsis={ellipsis}
                  />
                )}
                renderDocumentActions={(doc, { startRename, ellipsis }) => (
                  <DocumentRowActions
                    doc={doc}
                    folders={allFolders}
                    onChanged={afterChange}
                    onRename={startRename}
                    ellipsis={ellipsis}
                  />
                )}
              />
            )}
          </section>
        ) : state === 'loading' ? (
          <DocumentsTableSkeleton />
        ) : state === 'error' ? (
          <p className="text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : (
          <DocumentsTable
            layout={layout}
            folders={filteredFolders}
            documents={filteredDocs}
            emptyMessage={
              docFilter === 'all'
                ? 'Aucun document. Importez-en un depuis la barre du haut.'
                : 'Aucun document pour ce filtre.'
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
    </>
  );
}
