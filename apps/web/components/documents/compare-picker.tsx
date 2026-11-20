'use client';

import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Check, ChevronRight, FileText, Folder, Search } from 'lucide-react';
import {
  COMPARISON_FOCUS_MAX,
  COMPARISON_MAX_DOCUMENTS,
  COMPARISON_MIN_DOCUMENTS,
  sanitizeComparisonFocus,
  type DocumentSummary,
  type FolderSummary,
} from '@ordo/shared-types';
import { Modal } from '@/components/ui/modal';
import { OrdoLoader } from '@/components/ui/ordo-loader';
import { listAvecNotice } from '@/lib/api/documents';
import { listFolders } from '@/lib/api/folders';
import {
  buildFolderAncestors,
  documentLocationLabel,
  inferFolderNavDirection,
  listChildFolders,
} from '@/lib/folders-tree';
import { useWhen } from '@/lib/use-when';

type ComparePickerProps = {
  open: boolean;
  onClose: () => void;
  /**
   * Fiche Document : ancre exclue de la liste.
   * Absent (ex. Démarche) : l’utilisateur choisit 2 à 4 docs ; le premier coché est l’ancre.
   */
  excludeId?: string;
  /**
   * Limite aux Documents de cet ensemble (ex. une Démarche).
   * Affiche une **liste plate** à cocher (pas le parcours dossiers).
   */
  scopeIds?: ReadonlySet<string>;
  /** Ordre d’affichage souhaité (ex. ordre dans la Démarche). */
  preferredOrderIds?: readonly string[];
  title?: string;
  /**
   * Avec `excludeId` : ids des autres (1–3).
   * Sans : ids dans l’ordre de sélection (2–4), premier = ancre.
   * `focus` : objectif court optionnel.
   */
  onConfirm: (documentIds: string[], focus: string | null) => void;
};

/** Hauteur fixe : même rythme que FolderPicker / Déplacer. */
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

const btnPrimary =
  'w-full cursor-pointer rounded-xl bg-[var(--action-primary)] px-4 py-2.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto';

const btnSecondary =
  'w-full cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto';

/**
 * Choisit des Documents à comparer.
 * Fiche : parcours dossiers comme Déplacer.
 * Démarche (`scopeIds`) : liste plate des docs de la Démarche déjà décrits.
 */
export function ComparePicker({
  open,
  excludeId,
  scopeIds,
  preferredOrderIds,
  title = 'Comparer avec…',
  onClose,
  onConfirm,
}: ComparePickerProps) {
  const searchId = useId();
  const focusId = useId();
  const flat = Boolean(scopeIds);
  const pickSet = !excludeId;
  const minSelect = pickSet ? COMPARISON_MIN_DOCUMENTS : 1;
  const maxSelect = pickSet
    ? COMPARISON_MAX_DOCUMENTS
    : COMPARISON_MAX_DOCUMENTS - 1;

  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [slideDir, setSlideDir] = useState<SlideDir | null>(null);
  const [prevBrowseId, setPrevBrowseId] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  if (!flat && browseId !== prevBrowseId) {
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
    setFocus('');
    setSelected([]);
    setError(null);
    try {
      const [docs, tree] = await Promise.all([listAvecNotice(), listFolders()]);
      let next = docs.filter((d) => {
        if (excludeId && d.id === excludeId) return false;
        if (scopeIds && !scopeIds.has(d.id)) return false;
        return true;
      });
      if (preferredOrderIds && preferredOrderIds.length > 0) {
        const rank = new Map(preferredOrderIds.map((id, i) => [id, i]));
        next = [...next].sort(
          (a, b) =>
            (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
            (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER),
        );
      }
      setDocuments(next);
      setFolders(tree);
    } catch {
      setError('Impossible de charger la bibliothèque.');
      setDocuments([]);
    }
  }, [excludeId, scopeIds, preferredOrderIds]);

  useWhen(open, load);

  const nameFiltering = query.trim().length >= 1;
  const folded = fold(query.trim());

  useLayoutEffect(() => {
    if (flat || slideDir == null) return;
    const el = listRef.current;
    if (!el || prefersReducedMotion()) return;
    const fromX = slideDir === 'forward' ? SLIDE_X : `-${SLIDE_X}`;
    animatePanel(
      el,
      { opacity: 0, transform: `translateX(${fromX})` },
      { opacity: 1, transform: 'translateX(0)' },
      SLIDE_MS,
    );
  }, [browseId, slideDir, flat]);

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

  const flatVisible = useMemo(() => {
    if (!flat) return [];
    const all = documents ?? [];
    if (!nameFiltering) return all;
    return all.filter((d) => fold(d.title).includes(folded));
  }, [flat, documents, nameFiltering, folded]);

  function goTo(folderId: string | null) {
    if (folderId === browseId) return;
    setBrowseId(folderId);
  }

  function toggle(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= maxSelect) return prev;
      return [...prev, id];
    });
  }

  const canConfirm =
    selected.length >= minSelect && selected.length <= maxSelect;
  const emptyBrowse = children.length === 0 && docsHere.length === 0;
  const emptyFiltered =
    (nameFiltering &&
      visibleChildren.length === 0 &&
      visibleDocsHere.length === 0 &&
      elsewhereHits.length === 0) ||
    (!nameFiltering && emptyBrowse);

  const hint = pickSet
    ? `Choisissez ${COMPARISON_MIN_DOCUMENTS} à ${COMPARISON_MAX_DOCUMENTS} documents déjà décrits (${selected.length}/${COMPARISON_MAX_DOCUMENTS})`
    : `Documents déjà décrits · jusqu’à ${maxSelect} (${selected.length}/${maxSelect})`;

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:justify-end">
          <button type="button" className={btnSecondary} onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className={btnPrimary}
            disabled={!canConfirm || documents === null}
            onClick={() => onConfirm(selected, sanitizeComparisonFocus(focus))}
          >
            Comparer
            {selected.length > 0 ? ` (${selected.length})` : ''}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-[var(--text-secondary)]">{hint}</p>

        <div>
          <label
            htmlFor={focusId}
            className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase"
          >
            Sur quoi comparer ?{' '}
            <span className="font-normal normal-case tracking-normal">
              (optionnel)
            </span>
          </label>
          <textarea
            id={focusId}
            value={focus}
            onChange={(e) =>
              setFocus(e.target.value.slice(0, COMPARISON_FOCUS_MAX))
            }
            rows={2}
            maxLength={COMPARISON_FOCUS_MAX}
            placeholder="Ex. cotisations, franchise, délais de résiliation…"
            disabled={documents === null}
            className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
          />
          <p className="mt-1 text-xs text-[var(--text-tertiary)]">
            {focus.length}/{COMPARISON_FOCUS_MAX}
          </p>
        </div>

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
              placeholder={flat ? 'Titre…' : 'Dossier ou titre…'}
              autoComplete="off"
              enterKeyHint="search"
              disabled={documents === null}
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] py-3 pr-3 pl-9 text-base text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)] sm:py-2.5 sm:text-sm"
            />
          </div>
        </div>

        {flat ? (
          <div
            className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-default)]"
            role="region"
            aria-label="Documents de la démarche"
          >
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
                  className={`${LIST_HEIGHT} overflow-y-auto overscroll-contain`}
                  role="listbox"
                  aria-multiselectable
                >
                  {flatVisible.length === 0 ? (
                    <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                      {(documents ?? []).length === 0
                        ? 'Aucun document déjà décrit dans cette démarche. Décrivez-en au moins deux pour comparer.'
                        : 'Aucun document ne correspond.'}
                    </li>
                  ) : (
                    flatVisible.map((document) => (
                      <DocRow
                        key={document.id}
                        document={document}
                        checked={selected.includes(document.id)}
                        blocked={
                          !selected.includes(document.id) &&
                          selected.length >= maxSelect
                        }
                        subtitle={documentLocationLabel(
                          folders,
                          document.folderId,
                        )}
                        onToggle={() => toggle(document.id)}
                      />
                    ))
                  )}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <>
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
                  <li
                    key={folder.id}
                    className="flex min-w-0 items-center gap-1"
                  >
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
                    aria-multiselectable
                  >
                    {emptyFiltered ? (
                      <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                        {emptyBrowse && !nameFiltering
                          ? 'Aucun document décrit ici. Entrez dans un dossier ou cherchez.'
                          : 'Aucun dossier ni document ne correspond.'}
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
                          <DocRow
                            key={document.id}
                            document={document}
                            checked={selected.includes(document.id)}
                            blocked={
                              !selected.includes(document.id) &&
                              selected.length >= maxSelect
                            }
                            onToggle={() => toggle(document.id)}
                          />
                        ))}
                        {elsewhereHits.length > 0 ? (
                          <>
                            <li className="sticky top-0 z-[1] border-b border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2 text-[10px] font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                              Ailleurs dans la bibliothèque
                            </li>
                            {elsewhereHits.map((document) => (
                              <DocRow
                                key={document.id}
                                document={document}
                                checked={selected.includes(document.id)}
                                blocked={
                                  !selected.includes(document.id) &&
                                  selected.length >= maxSelect
                                }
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
          </>
        )}

        {error && documents !== null ? (
          <p className="text-sm text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

function DocRow({
  document,
  checked,
  blocked,
  subtitle,
  onToggle,
}: {
  document: DocumentSummary;
  checked: boolean;
  blocked: boolean;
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
        disabled={blocked}
        onClick={onToggle}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-3 py-3 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span
          aria-hidden
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
            checked
              ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
              : 'border-[var(--border-default)] bg-[var(--background-elevated)]'
          }`}
        >
          {checked ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : null}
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
      </button>
    </li>
  );
}
