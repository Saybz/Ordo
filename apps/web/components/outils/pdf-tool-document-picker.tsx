'use client';

import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronRight, FileText, Folder, Search } from 'lucide-react';
import type { DocumentSummary, FolderSummary } from '@ordo/shared-types';
import { Modal } from '@/components/ui/modal';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { listDocuments } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import {
  buildFolderAncestors,
  documentLocationLabel,
  inferFolderNavDirection,
  listChildFolders,
} from '@/lib/folders-tree';
import { useWhen } from '@/lib/use-when';

type PdfToolDocumentPickerProps = {
  open: boolean;
  onClose: () => void;
  onPick: (doc: DocumentSummary) => void;
  /** Document déjà choisi (exclu de la liste). */
  excludeId?: string;
};

/** Hauteur fixe : même rythme que FolderPicker / Démarche. */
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

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]';

/**
 * Choisit un Document PDF : parcours dossiers comme Déplacer / Démarche.
 */
export function PdfToolDocumentPicker({
  open,
  onClose,
  onPick,
  excludeId,
}: PdfToolDocumentPickerProps) {
  const searchId = useId();
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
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
    setError(null);
    try {
      const [docs, tree] = await Promise.all([listDocuments(), listFolders()]);
      setDocuments(
        docs.filter(
          (d) =>
            d.mimeType === 'application/pdf' &&
            (!excludeId || d.id !== excludeId),
        ),
      );
      setFolders(tree);
    } catch {
      setError('Impossible de charger la bibliothèque.');
      setDocuments([]);
    }
  }, [excludeId]);

  useWhen(open, load);

  const nameFiltering = query.trim().length >= 1;
  const folded = fold(query.trim());

  useLayoutEffect(() => {
    if (slideDir == null) return;
    const el = listRef.current;
    if (!el || prefersReducedMotion()) return;
    const fromX = slideDir === 'forward' ? SLIDE_X : `-${SLIDE_X}`;
    animatePanel(
      el,
      { opacity: 0, transform: `translateX(${fromX})` },
      { opacity: 1, transform: 'translateX(0)' },
      SLIDE_MS,
    );
  }, [browseId, slideDir]);

  const ancestors = useMemo(
    () => (browseId ? buildFolderAncestors(folders, browseId) : []),
    [folders, browseId],
  );
  const browseFolder = browseId
    ? (folders.find((f) => f.id === browseId) ?? null)
    : null;
  const children = useMemo(
    () => listChildFolders(folders, browseId),
    [folders, browseId],
  );
  const placeLabel = documentLocationLabel(folders, browseId);

  const docsHere = useMemo(() => {
    return (documents ?? []).filter((d) => d.folderId === browseId);
  }, [documents, browseId]);

  const visibleChildren = useMemo(() => {
    if (!nameFiltering) return children;
    return children.filter((f) => fold(f.name).includes(folded));
  }, [children, nameFiltering, folded]);

  const visibleDocsHere = useMemo(() => {
    if (!nameFiltering) return docsHere;
    return docsHere.filter((d) => fold(d.title).includes(folded));
  }, [docsHere, nameFiltering, folded]);

  const elsewhereHits = useMemo(() => {
    if (!nameFiltering) return [];
    return (documents ?? []).filter(
      (d) => d.folderId !== browseId && fold(d.title).includes(folded),
    );
  }, [documents, nameFiltering, folded, browseId]);

  function goTo(folderId: string | null) {
    if (folderId === browseId) return;
    setBrowseId(folderId);
  }

  const emptyBrowse = children.length === 0 && docsHere.length === 0;
  const emptyFiltered =
    (nameFiltering &&
      visibleChildren.length === 0 &&
      visibleDocsHere.length === 0 &&
      elsewhereHits.length === 0) ||
    (!nameFiltering && emptyBrowse);

  return (
    <Modal
      open={open}
      title="Choisir un PDF…"
      onClose={onClose}
      footer={
        <button type="button" className={btnSecondary} onClick={onClose}>
          Annuler
        </button>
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
          <div className="relative mt-1.5">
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
              disabled={documents === null}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] py-3 pr-3 pl-9 text-base text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)] sm:py-2.5 sm:text-sm"
            />
          </div>
        </div>

        <nav aria-label="Emplacement" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-[var(--text-tertiary)]">
            <li>
              <button
                type="button"
                onClick={() => goTo(null)}
                className={`cursor-pointer rounded px-1 py-0.5 hover:bg-[var(--background-subtle)] hover:text-[var(--text-brand)] ${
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
                  className="cursor-pointer truncate rounded px-1 py-0.5 hover:bg-[var(--background-subtle)] hover:text-[var(--text-brand)]"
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

        <div
          className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-default)]"
          role="region"
          aria-label={`Contenu de ${placeLabel}`}
        >
          <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-3 py-2.5 text-xs text-[var(--text-tertiary)]">
            <span className="min-w-0 truncate">
              Dans{' '}
              <span className="font-medium text-[var(--text-secondary)]">
                {placeLabel}
              </span>
            </span>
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
                className={`${LIST_HEIGHT} overflow-y-auto overscroll-contain`}
                role="listbox"
              >
                {emptyFiltered ? (
                  <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                    {emptyBrowse && !nameFiltering
                      ? 'Aucun PDF ici. Entrez dans un dossier ou cherchez.'
                      : 'Aucun dossier ni PDF ne correspond.'}
                  </li>
                ) : (
                  <>
                    {visibleChildren.map((folder) => {
                      const hasChildren = folders.some(
                        (f) => f.parentId === folder.id,
                      );
                      const docCount = (documents ?? []).filter(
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
                            className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 py-3 text-left hover:bg-[var(--background-subtle)]"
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
                      <li
                        key={document.id}
                        role="option"
                        className="border-b border-[var(--border-default)] last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => onPick(document)}
                          className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 py-3 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--background-subtle)]"
                        >
                          <FileText
                            aria-hidden
                            className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                            strokeWidth={1.75}
                          />
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {document.title}
                          </span>
                        </button>
                      </li>
                    ))}
                    {elsewhereHits.length > 0 ? (
                      <>
                        <li className="sticky top-0 z-[1] border-b border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2 text-[10px] font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                          Ailleurs dans la bibliothèque
                        </li>
                        {elsewhereHits.map((document) => (
                          <li
                            key={document.id}
                            role="option"
                            className="border-b border-[var(--border-default)] last:border-b-0"
                          >
                            <button
                              type="button"
                              onClick={() => onPick(document)}
                              className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 py-3 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--background-subtle)]"
                            >
                              <FileText
                                aria-hidden
                                className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                                strokeWidth={1.75}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">
                                  {document.title}
                                </span>
                                <span className="block truncate text-xs text-[var(--text-tertiary)]">
                                  {documentLocationLabel(
                                    folders,
                                    document.folderId,
                                  )}
                                </span>
                              </span>
                            </button>
                          </li>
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
