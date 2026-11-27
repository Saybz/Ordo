'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { FolderPlus } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { useAuth } from '@/components/auth-provider';
import { DocumentRowActions } from '@/components/documents/document-row-actions';
import { DocumentsTable } from '@/components/documents/documents-table';
import { LibraryDndProvider } from '@/components/documents/library-dnd';
import { LibraryLayoutToggle } from '@/components/documents/library-layout-toggle';
import { LibraryOrdoActions } from '@/components/documents/library-ordo-actions';
import {
  LibrarySelectionHost,
  LibrarySelectionToggle,
} from '@/components/documents/library-selection-host';
import { LibrarySearchToolbar } from '@/components/documents/library-search-toolbar';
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
import { pageMeasure } from '@/lib/page-measure';
import { useDocumentSearch } from '@/lib/use-document-search';
import { useLibrarySelection } from '@/lib/use-library-selection';
import { usePollWhile } from '@/lib/use-poll-while';
import { useWhen } from '@/lib/use-when';
import { DocumentsTableSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast-provider';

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
  const toast = useToast();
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
  const [aRangerCount, setARangerCount] = useState(0);
  const [proposeAllPending, setProposeAllPending] = useState(false);
  const [proposeAllError, setProposeAllError] = useState<string | null>(null);
  const [proposeResult, setProposeResult] =
    useState<ProposeRangementResult | null>(null);
  const proposeAllStarted = useRef<number | null>(null);
  const proposeAllSeen = useRef<{ count: number; at: number } | null>(null);
  const proposeSnapshot = useRef<ProposeSnapshotItem[] | null>(null);
  const selection = useLibrarySelection();
  const tableSelection = {
    active: selection.active,
    selectedIds: selection.selected,
    onToggle: selection.toggle,
    onLongPressEnter: selection.enter,
  };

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
      setARangerCount(aRanger.length);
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

  const refreshARangerCount = useCallback(async () => {
    try {
      const aRanger = await listARanger();
      setARangerCount(aRanger.length);
    } catch {
      // garde le compteur affiché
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
      void refreshARangerCount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur');
      setState('error');
    }
  }, [refreshSansNotice, refreshSansRangement, refreshARangerCount]);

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
      await refreshARangerCount();
    } catch {
      // garde l'état affiché
    }
  }, [refreshSansNotice, refreshSansRangement, refreshARangerCount]);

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
    if (describeAllPending) return;
    if (sansNoticeCount === 0) {
      toast({
        message:
          'Aucun document à décrire — tous les prêts ont déjà une Notice.',
      });
      return;
    }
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
  const ordoActions = [
    ...(sansNoticeCount > 0
      ? [
          {
            id: 'describe',
            label:
              sansNoticeCount === 1
                ? 'Décrire · 1'
                : `Décrire · ${sansNoticeCount}`,
            labelMd:
              sansNoticeCount === 1
                ? 'Décrire 1 document'
                : `Décrire ${sansNoticeCount} documents`,
            pending: describeAllPending,
            pendingLabel: 'Description…',
            onClick: () => void onDescribeAll(),
          },
        ]
      : []),
    ...(sansRangementCount > 0
      ? [
          {
            id: 'propose',
            label:
              sansRangementCount === 1
                ? 'Ranger · 1'
                : `Ranger · ${sansRangementCount}`,
            labelMd:
              sansRangementCount === 1
                ? 'Proposer un dossier'
                : `Proposer un dossier pour ${sansRangementCount} documents`,
            pending: proposeAllPending,
            pendingLabel: 'Proposition…',
            onClick: () => void onProposeAll(),
          },
        ]
      : []),
    ...(aRangerCount > 0
      ? [
          {
            id: 'a-ranger',
            label:
              aRangerCount === 1
                ? 'À ranger · 1'
                : `À ranger · ${aRangerCount}`,
            labelMd:
              aRangerCount === 1
                ? '1 document à ranger'
                : `${aRangerCount} documents à ranger`,
            href: '/a-ranger',
          },
        ]
      : []),
  ];

  return (
    <div
      className={`${pageMeasure.library}${selection.active ? ' pb-28' : ''}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3 lg:mb-4">
        <h1 className="hidden text-2xl font-semibold text-[var(--text-primary)] md:block md:text-3xl">
          Mes documents
        </h1>
        <div className="hidden md:ml-auto md:flex md:items-center md:gap-2">
          <LibrarySelectionToggle selection={selection} />
          <LibraryLayoutToggle layout={layout} onChange={setLayout} />
        </div>
      </div>

      <LibrarySearchToolbar
        value={query}
        onChange={setQuery}
        placeholder="Rechercher dans mes documents…"
        trailing={
          <>
            <span className="md:hidden">
              <LibrarySelectionToggle selection={selection} />
            </span>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              aria-label="Créer un dossier"
              title="Créer un dossier"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] md:h-auto md:w-auto md:gap-2 md:px-3 md:py-2.5 md:text-sm md:font-medium md:text-[var(--text-secondary)]"
            >
              <FolderPlus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              <span className="hidden md:inline">Créer un dossier</span>
            </button>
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

      <LibraryOrdoActions actions={ordoActions} />
      {describeAllError ? (
        <p className="mb-3 text-sm text-[var(--status-error)]" role="alert">
          {describeAllError}
        </p>
      ) : null}
      {proposeAllError ? (
        <p className="mb-3 text-sm text-[var(--status-error)]" role="alert">
          {proposeAllError}
        </p>
      ) : null}
      {proposeResult ? (
        <ProposeRangementResultDialog
          result={proposeResult}
          onClose={() => setProposeResult(null)}
          onAccepted={async () => {
            await refreshQuiet();
          }}
        />
      ) : null}

      <LibraryDndProvider
        allFolders={allFolders}
        onMoved={afterChange}
        enabled={!selection.active}
      >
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
                selection={tableSelection}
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
            selection={tableSelection}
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

      <LibrarySelectionHost
        selection={selection}
        documents={
          search.status === 'ready' || search.status === 'loading'
            ? searchDocs
            : filteredDocs
        }
        folders={allFolders}
        onChanged={afterChange}
      />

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
    </div>
  );
}
