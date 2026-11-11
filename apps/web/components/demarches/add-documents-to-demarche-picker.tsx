'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  ListFilter,
  Search,
} from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { Modal } from '@/components/ui/modal';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { useToast } from '@/components/ui/toast-provider';
import { addDemarcheDocument } from '@/lib/api/demarches';
import { listDocuments } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import {
  buildFolderAncestors,
  documentLocationLabel,
  inferFolderNavDirection,
  listChildFolders,
} from '@/lib/folders-tree';
import {
  filterLibraryDocuments,
  sortLibraryDocuments,
  sortLibraryFolders,
  type LibraryDocFilter,
  type LibrarySort,
} from '@/lib/library-view';
import { useIsClient } from '@/lib/use-is-client';
import { useWhen } from '@/lib/use-when';

const TYPE_FILTERS: {
  id: Exclude<LibraryDocFilter, 'all' | 'a_ranger'>;
  label: string;
}[] = [
  { id: 'pdf', label: 'PDF' },
  { id: 'image', label: 'Image' },
];

type AddDocumentsToDemarchePickerProps = {
  open: boolean;
  demarcheId: string;
  demarcheName: string;
  /** Ids déjà liés (hors Corbeille). */
  linkedIds: ReadonlySet<string>;
  onClose: () => void;
  /** Après validation réussie : recharger le détail. */
  onAdded: () => void | Promise<void>;
};

const btnPrimary =
  'w-full cursor-pointer rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto';

const btnSecondary =
  'w-full cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto';

/** Hauteur fixe de la liste : même rythme que FolderPicker (déplacer). */
const LIST_HEIGHT = 'h-[min(40vh,16rem)]';
const SLIDE_MS = 200;
const SLIDE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const SLIDE_X = '0.85rem';

type SlideDir = 'forward' | 'back';

function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function animatePanel(
  el: HTMLElement,
  from: Keyframe,
  to: Keyframe,
  duration: number,
): Animation {
  el.getAnimations().forEach((a) => a.cancel());
  return el.animate([from, to], {
    duration,
    easing: SLIDE_EASE,
    fill: 'both',
  });
}

/**
 * Depuis la page Démarche : parcours comme le déplacement (niveaux + fil),
 * coches persistantes d’un dossier à l’autre, puis validation groupée.
 */
export function AddDocumentsToDemarchePicker({
  open,
  demarcheId,
  demarcheName,
  linkedIds,
  onClose,
  onAdded,
}: AddDocumentsToDemarchePickerProps) {
  const toast = useToast();
  const searchId = useId();
  const listId = useId();
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<LibraryDocFilter>('all');
  const [sort, setSort] = useState<LibrarySort>('updated_desc');
  /** Parcours dossiers, tous les récents (comme l’accueil), ou seule la sélection. */
  const [listView, setListView] = useState<'browse' | 'recents' | 'selected'>(
    'browse',
  );
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState(false);
  const [slideDir, setSlideDir] = useState<SlideDir | null>(null);
  const [prevBrowseId, setPrevBrowseId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  if (browseId !== prevBrowseId) {
    setPrevBrowseId(browseId);
    setSlideDir(inferFolderNavDirection(folders, prevBrowseId, browseId));
  }

  const load = useCallback(async () => {
    setDocuments(null);
    setFolders([]);
    setBrowseId(null);
    setPrevBrowseId(null);
    setSlideDir(null);
    setQuery('');
    setTypeFilter('all');
    setSort('updated_desc');
    setListView('browse');
    setError(null);
    setSelected(new Set());
    setPending(false);
    try {
      const [docs, tree] = await Promise.all([listDocuments(), listFolders()]);
      setDocuments(docs);
      setFolders(tree);
    } catch {
      setError('Impossible de charger la bibliothèque.');
      setDocuments([]);
    }
  }, []);

  useWhen(open, load);

  const nameFiltering = query.trim().length >= 1;
  const folded = fold(query.trim());

  useLayoutEffect(() => {
    if (listView !== 'browse' || slideDir == null) return;
    const el = listRef.current;
    if (!el || prefersReducedMotion()) return;
    const fromX = slideDir === 'forward' ? SLIDE_X : `-${SLIDE_X}`;
    animatePanel(
      el,
      { opacity: 0, transform: `translateX(${fromX})` },
      { opacity: 1, transform: 'translateX(0)' },
      SLIDE_MS,
    );
  }, [browseId, slideDir, listView]);

  const ancestors = useMemo(
    () => (browseId ? buildFolderAncestors(folders, browseId) : []),
    [folders, browseId],
  );
  const browseFolder = browseId
    ? (folders.find((f) => f.id === browseId) ?? null)
    : null;
  const children = useMemo(
    () =>
      sortLibraryFolders(listChildFolders(folders, browseId), sort),
    [folders, browseId, sort],
  );
  const placeLabel = documentLocationLabel(folders, browseId);

  const typedDocuments = useMemo(() => {
    return sortLibraryDocuments(
      filterLibraryDocuments(documents ?? [], typeFilter),
      sort,
    );
  }, [documents, typeFilter, sort]);

  const docsHere = useMemo(() => {
    return typedDocuments.filter((d) => d.folderId === browseId);
  }, [typedDocuments, browseId]);

  const visibleChildren = useMemo(() => {
    if (typeFilter !== 'all') return [];
    if (!nameFiltering) return children;
    return children.filter((f) => fold(f.name).includes(folded));
  }, [children, nameFiltering, folded, typeFilter]);

  const visibleDocsHere = useMemo(() => {
    if (!nameFiltering) return docsHere;
    return docsHere.filter((d) => fold(d.title).includes(folded));
  }, [docsHere, nameFiltering, folded]);

  const elsewhereHits = useMemo(() => {
    if (!nameFiltering) return [];
    return typedDocuments.filter(
      (d) => d.folderId !== browseId && fold(d.title).includes(folded),
    );
  }, [typedDocuments, nameFiltering, folded, browseId]);

  const selectedDocs = useMemo(() => {
    if (!documents) return [];
    return sortLibraryDocuments(
      filterLibraryDocuments(
        documents.filter((d) => selected.has(d.id)),
        typeFilter,
      ).filter((d) => !nameFiltering || fold(d.title).includes(folded)),
      sort,
    );
  }, [documents, selected, typeFilter, nameFiltering, folded, sort]);

  /** Comme l’accueil / `/recents` : toute la bibliothèque, plus récemment ajoutés d’abord. */
  const recentDocs = useMemo(() => {
    let list = filterLibraryDocuments(documents ?? [], typeFilter);
    if (nameFiltering) {
      list = list.filter((d) => fold(d.title).includes(folded));
    }
    return [...list].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [documents, typeFilter, nameFiltering, folded]);

  function goTo(folderId: string | null) {
    if (folderId === browseId && listView === 'browse') return;
    setListView('browse');
    setBrowseId(folderId);
  }

  function toggle(documentId: string) {
    if (linkedIds.has(documentId) || pending) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(documentId)) next.delete(documentId);
      else next.add(documentId);
      return next;
    });
  }

  function toggleShowSelected() {
    if (selected.size === 0 || pending) return;
    setListView((v) => (v === 'selected' ? 'browse' : 'selected'));
  }

  if (listView === 'selected' && selected.size === 0) {
    setListView('browse');
  }

  async function confirm() {
    if (selected.size === 0 || pending) return;
    const ids = [...selected];
    setPending(true);
    setError(null);
    try {
      for (const id of ids) {
        await addDemarcheDocument(demarcheId, id);
      }
      await onAdded();
      toast({
        message:
          ids.length === 1
            ? `1 document ajouté à ${demarcheName}`
            : `${ids.length} documents ajoutés à ${demarcheName}`,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ajout impossible');
      await onAdded();
    } finally {
      setPending(false);
    }
  }

  const confirmLabel =
    selected.size === 0
      ? 'Ajouter'
      : selected.size === 1
        ? 'Ajouter 1 document'
        : `Ajouter ${selected.size} documents`;

  const emptyBrowse = children.length === 0 && docsHere.length === 0;
  const emptyFiltered =
    listView === 'browse' &&
    (nameFiltering || typeFilter !== 'all') &&
    visibleChildren.length === 0 &&
    visibleDocsHere.length === 0 &&
    elsewhereHits.length === 0;

  return (
    <Modal
      open={open}
      title="Ajouter des documents"
      onClose={onClose}
      footer={
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:justify-end">
          <button
            type="button"
            className={btnSecondary}
            onClick={onClose}
            disabled={pending}
          >
            Annuler
          </button>
          <button
            type="button"
            className={btnPrimary}
            disabled={selected.size === 0 || pending || documents === null}
            onClick={() => void confirm()}
          >
            {pending ? 'Ajout…' : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div>
          <label
            htmlFor={searchId}
            className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase"
          >
            Chercher
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--icon-default)]"
                strokeWidth={1.75}
              />
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault();
                }}
                placeholder="Dossier ou titre…"
                autoComplete="off"
                enterKeyHint="search"
                disabled={pending || documents === null}
                className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] py-3 pr-3 pl-9 text-base text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)] sm:py-2.5 sm:text-sm"
              />
            </div>
            <BrowseFilterMenu
              typeFilter={typeFilter}
              sort={sort}
              listView={listView}
              disabled={pending || documents === null}
              onTypeFilterChange={setTypeFilter}
              onSortChange={setSort}
              onListViewChange={setListView}
            />
          </div>
        </div>

        {listView === 'browse' ? (
          <nav aria-label="Emplacement" className="min-w-0">
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-[var(--text-tertiary)]">
              <li>
                <button
                  type="button"
                  onClick={() => goTo(null)}
                  disabled={pending}
                  className={`cursor-pointer rounded px-1 py-0.5 hover:bg-[var(--background-subtle)] hover:text-[var(--text-brand)] disabled:cursor-default disabled:opacity-60 ${
                    browseId == null
                      ? 'font-medium text-[var(--text-primary)]'
                      : ''
                  }`}
                >
                  Mes documents
                </button>
              </li>
              {ancestors.map((folder) => (
                <li key={folder.id} className="flex min-w-0 items-center gap-1">
                  <span aria-hidden>/</span>
                  <button
                    type="button"
                    onClick={() => goTo(folder.id)}
                    disabled={pending}
                    className="cursor-pointer truncate rounded px-1 py-0.5 hover:bg-[var(--background-subtle)] hover:text-[var(--text-brand)] disabled:cursor-default disabled:opacity-60"
                  >
                    {folder.name}
                  </button>
                </li>
              ))}
              {browseFolder ? (
                <li className="flex min-w-0 items-center gap-1">
                  <span aria-hidden>/</span>
                  <span
                    className="truncate px-1 py-0.5 font-medium text-[var(--text-primary)]"
                    aria-current="location"
                  >
                    {browseFolder.name}
                  </span>
                </li>
              ) : null}
            </ol>
          </nav>
        ) : null}

        <div
          className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-default)]"
          role="region"
          aria-label={
            listView === 'selected'
              ? 'Documents sélectionnés'
              : listView === 'recents'
                ? 'Documents récemment ajoutés'
                : `Contenu de ${placeLabel}`
          }
        >
          <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-3 py-2.5 text-xs text-[var(--text-tertiary)]">
            {listView === 'selected' ? (
              <>
                <span className="min-w-0 truncate font-medium text-[var(--text-secondary)]">
                  Sélection
                </span>
                <button
                  type="button"
                  onClick={() => setListView('browse')}
                  disabled={pending}
                  className="cursor-pointer font-medium text-[var(--text-brand)] hover:underline disabled:cursor-default disabled:opacity-60"
                >
                  Retour
                </button>
                <button
                  type="button"
                  aria-pressed
                  onClick={toggleShowSelected}
                  disabled={pending}
                  className="ml-auto shrink-0 cursor-pointer rounded-full bg-[var(--action-primary)] px-2 py-0.5 font-medium text-[var(--text-on-brand)]"
                >
                  {selected.size} sélectionné
                  {selected.size > 1 ? 's' : ''}
                </button>
              </>
            ) : listView === 'recents' ? (
              <>
                <span className="min-w-0 truncate font-medium text-[var(--text-secondary)]">
                  Récemment ajoutés
                </span>
                <button
                  type="button"
                  onClick={() => setListView('browse')}
                  disabled={pending}
                  className="cursor-pointer font-medium text-[var(--text-brand)] hover:underline disabled:cursor-default disabled:opacity-60"
                >
                  Parcourir
                </button>
                {selected.size > 0 ? (
                  <button
                    type="button"
                    aria-pressed={false}
                    onClick={toggleShowSelected}
                    disabled={pending}
                    className="ml-auto shrink-0 cursor-pointer rounded-full px-2 py-0.5 font-medium text-[var(--text-brand)] hover:bg-[var(--background-subtle)] disabled:cursor-default disabled:opacity-60"
                  >
                    {selected.size} sélectionné
                    {selected.size > 1 ? 's' : ''}
                  </button>
                ) : null}
              </>
            ) : (
              <>
                <span className="min-w-0 truncate">
                  Dans{' '}
                  <span className="font-medium text-[var(--text-secondary)]">
                    {placeLabel}
                  </span>
                </span>
                {selected.size > 0 ? (
                  <button
                    type="button"
                    aria-pressed={false}
                    onClick={toggleShowSelected}
                    disabled={pending}
                    className="ml-auto shrink-0 cursor-pointer rounded-full px-2 py-0.5 font-medium text-[var(--text-brand)] hover:bg-[var(--background-subtle)] disabled:cursor-default disabled:opacity-60"
                  >
                    {selected.size} sélectionné
                    {selected.size > 1 ? 's' : ''}
                  </button>
                ) : null}
              </>
            )}
          </div>

          <div className={`${LIST_HEIGHT} overflow-hidden`}>
            {error && documents === null ? (
              <p
                className="flex h-full items-center justify-center px-3 text-center text-sm text-[var(--status-error)]"
                role="alert"
              >
                {error}
              </p>
            ) : documents === null ? (
              <div className="flex h-full items-center justify-center">
                <OrdoLoader size="sm" />
              </div>
            ) : (
              <ul
                ref={listRef}
                id={listId}
                className={`${LIST_HEIGHT} overflow-y-auto overscroll-contain`}
                role="listbox"
                aria-multiselectable
              >
                {listView === 'selected' ? (
                  selectedDocs.length === 0 ? (
                    <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                      Aucun document dans cette sélection filtrée.
                    </li>
                  ) : (
                    selectedDocs.map((document) => (
                      <DocumentPickRow
                        key={document.id}
                        document={document}
                        present={linkedIds.has(document.id)}
                        checked={selected.has(document.id)}
                        pending={pending}
                        subtitle={documentLocationLabel(
                          folders,
                          document.folderId,
                        )}
                        onToggle={() => toggle(document.id)}
                      />
                    ))
                  )
                ) : listView === 'recents' ? (
                  recentDocs.length === 0 ? (
                    <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                      Aucun document récent.
                    </li>
                  ) : (
                    recentDocs.map((document) => (
                      <DocumentPickRow
                        key={document.id}
                        document={document}
                        present={linkedIds.has(document.id)}
                        checked={selected.has(document.id)}
                        pending={pending}
                        subtitle={documentLocationLabel(
                          folders,
                          document.folderId,
                        )}
                        onToggle={() => toggle(document.id)}
                      />
                    ))
                  )
                ) : emptyBrowse &&
                  !nameFiltering &&
                  typeFilter === 'all' ? (
                  <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                    Dossier vide. Naviguez ailleurs ou filtrez.
                  </li>
                ) : emptyFiltered ? (
                  <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                    Aucun dossier ni document ne correspond.
                  </li>
                ) : (
                  <>
                    {visibleChildren.map((folder) => {
                      const hasChildren = folders.some(
                        (f) => f.parentId === folder.id,
                      );
                      const docCount = typedDocuments.filter(
                        (d) => d.folderId === folder.id,
                      ).length;
                      return (
                        <li
                          key={folder.id}
                          className="border-b border-[var(--border-default)] last:border-b-0"
                        >
                          <button
                            type="button"
                            onClick={() => goTo(folder.id)}
                            disabled={pending}
                            className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 py-3 text-left hover:bg-[var(--background-subtle)] disabled:cursor-default disabled:opacity-60"
                          >
                            <Folder
                              aria-hidden
                              className="h-4 w-4 shrink-0 text-[var(--action-primary)]"
                              strokeWidth={1.75}
                            />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">
                              {folder.name}
                              {docCount > 0 ? (
                                <span className="font-normal text-[var(--text-tertiary)]">
                                  {' '}
                                  · {docCount}
                                </span>
                              ) : null}
                            </span>
                            {hasChildren || docCount > 0 ? (
                              <ChevronRight
                                aria-hidden
                                className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                                strokeWidth={1.75}
                              />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                    {visibleDocsHere.map((document) => (
                      <DocumentPickRow
                        key={document.id}
                        document={document}
                        present={linkedIds.has(document.id)}
                        checked={selected.has(document.id)}
                        pending={pending}
                        onToggle={() => toggle(document.id)}
                      />
                    ))}
                    {elsewhereHits.length > 0 ? (
                      <>
                        <li className="sticky top-0 z-[1] border-b border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2 text-[10px] font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                          Ailleurs dans la bibliothèque
                        </li>
                        {elsewhereHits.map((document) => (
                          <DocumentPickRow
                            key={document.id}
                            document={document}
                            present={linkedIds.has(document.id)}
                            checked={selected.has(document.id)}
                            pending={pending}
                            subtitle={documentLocationLabel(
                              folders,
                              document.folderId,
                            )}
                            onToggle={() => toggle(document.id)}
                          />
                        ))}
                      </>
                    ) : null}
                  </>
                )}
              </ul>
            )}
          </div>
        </div>

        {error && documents !== null ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

function BrowseFilterMenu({
  typeFilter,
  sort,
  listView,
  disabled,
  onTypeFilterChange,
  onSortChange,
  onListViewChange,
}: {
  typeFilter: LibraryDocFilter;
  sort: LibrarySort;
  listView: 'browse' | 'recents' | 'selected';
  disabled: boolean;
  onTypeFilterChange: (filter: LibraryDocFilter) => void;
  onSortChange: (sort: LibrarySort) => void;
  onListViewChange: (view: 'browse' | 'recents' | 'selected') => void;
}) {
  const mounted = useIsClient();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const recentsActive = listView === 'recents';
  const hasActive =
    typeFilter !== 'all' || sort !== 'updated_desc' || recentsActive;

  function placePanel() {
    const el = triggerRef.current;
    if (!el) return;
    const host = el.closest('dialog');
    setPortalHost(host instanceof HTMLElement ? host : document.body);
    const r = el.getBoundingClientRect();
    const mw = Math.min(288, window.innerWidth - 16);
    let left = r.right - mw;
    if (left < 8) left = 8;
    let top = r.bottom + 8;
    if (top + 220 > window.innerHeight - 8) {
      top = Math.max(8, r.top - 8 - 220);
    }
    setCoords({ top, left });
  }

  useLayoutEffect(() => {
    if (!open) return;
    placePanel();
    const id = requestAnimationFrame(() => placePanel());
    function onReposition() {
      placePanel();
    }
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    /** Capture : évite que Escape ferme toute la modale `showModal`. */
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  /**
   * Portal dans le `<dialog>` (top layer), pas `document.body` — sinon le
   * panneau reste invisible derrière la modale.
   */
  const panel =
    open && coords && mounted && portalHost
      ? createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label="Filtres et tri"
            style={{ top: coords.top, left: coords.left }}
            className="fixed z-[80] w-[min(calc(100vw-2rem),18rem)] rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-3 shadow-[0_4px_14px_rgb(60_50_40/0.08)]"
          >
            <div
              role="group"
              aria-label="Vue et type"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                aria-pressed={recentsActive}
                onClick={() => {
                  onListViewChange(recentsActive ? 'browse' : 'recents');
                  setOpen(false);
                }}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  recentsActive
                    ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
                    : 'border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]'
                }`}
              >
                Récents
              </button>
              {TYPE_FILTERS.map((chip) => {
                const active = typeFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onTypeFilterChange(active ? 'all' : chip.id)
                    }
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
                        : 'border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 border-t border-[var(--border-default)] pt-3">
              <label className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                <span className="text-[var(--text-tertiary)]">Trier</span>
                <span className="relative inline-flex min-w-0 flex-1 items-center">
                  <select
                    value={sort}
                    onChange={(e) =>
                      onSortChange(e.target.value as LibrarySort)
                    }
                    aria-label="Trier"
                    disabled={recentsActive}
                    className="w-full cursor-pointer appearance-none rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] py-1.5 pr-8 pl-3 text-sm font-medium text-[var(--text-secondary)] outline-none hover:bg-[var(--background-subtle)] focus-visible:border-[var(--action-primary)] disabled:cursor-default disabled:opacity-60"
                  >
                    <option value="updated_desc">Plus récents</option>
                    <option value="name_asc">Nom A → Z</option>
                  </select>
                  <ChevronDown
                    aria-hidden
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--icon-default)]"
                    strokeWidth={1.75}
                  />
                </span>
              </label>
              {recentsActive ? (
                <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                  Liste plate : du plus récemment ajouté au plus ancien, comme
                  sur l’accueil.
                </p>
              ) : null}
            </div>
          </div>,
          portalHost,
        )
      : null;

  return (
    <div className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label="Filtres et tri"
        title="Filtres et tri"
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-colors disabled:cursor-default disabled:opacity-60 ${
          hasActive || open
            ? 'border-[var(--action-primary)] bg-[var(--status-success-subtle)] text-[var(--action-primary)]'
            : 'border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--icon-default)] hover:bg-[var(--background-subtle)]'
        }`}
      >
        <ListFilter className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        {hasActive ? (
          <span
            className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--action-primary)]"
            aria-hidden
          />
        ) : null}
      </button>
      {panel}
    </div>
  );
}

function DocumentPickRow({
  document,
  present,
  checked,
  pending,
  subtitle,
  onToggle,
}: {
  document: DocumentSummary;
  present: boolean;
  checked: boolean;
  pending: boolean;
  subtitle?: string;
  onToggle: () => void;
}) {
  return (
    <li
      role="option"
      aria-selected={checked}
      className="border-b border-[var(--border-default)] last:border-b-0"
    >
      <button
        type="button"
        disabled={present || pending}
        onClick={onToggle}
        className={`flex min-h-11 w-full items-center gap-3 px-3 py-3 text-left text-sm ${
          present
            ? 'cursor-default text-[var(--text-tertiary)]'
            : checked
              ? 'cursor-pointer bg-[var(--background-subtle)] text-[var(--text-primary)]'
              : 'cursor-pointer text-[var(--text-primary)] hover:bg-[var(--background-subtle)]'
        }`}
      >
        <span
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
            present
              ? 'border-[var(--border-default)] bg-[var(--background-subtle)]'
              : checked
                ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
                : 'border-[var(--border-default)] bg-[var(--background-elevated)]'
          }`}
          aria-hidden
        >
          {present || checked ? (
            <Check className="h-3 w-3" strokeWidth={2.5} />
          ) : null}
        </span>
        <FileText
          aria-hidden
          className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
          strokeWidth={1.75}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{document.title}</span>
          {subtitle ? (
            <span className="block truncate text-xs text-[var(--text-tertiary)]">
              {subtitle}
            </span>
          ) : null}
        </span>
        {present ? (
          <span className="shrink-0 text-xs">Déjà présent</span>
        ) : null}
      </button>
    </li>
  );
}
