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
import { ChevronRight, Folder, Search } from 'lucide-react';
import type { FolderSummary } from '@ordo/shared-types';
import {
  buildFolderAncestors,
  documentLocationLabel,
  inferFolderNavDirection,
  listChildFolders,
  searchFolders,
} from '@/lib/folders-tree';

const ROOT_ID = '';
/** Hauteur fixe de la liste : évite le saut de layout vide ↔ plein. */
const LIST_HEIGHT = 'h-[min(40vh,16rem)]';
const SLIDE_MS = 200;
const SLIDE_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const SLIDE_X = '0.85rem';

type SlideDir = 'forward' | 'back';

/** Mode création exposé au parent (pied de modale Retour / Créer). */
export type FolderCreateMode = {
  exit: () => void;
  submit: () => void;
  canSubmit: boolean;
  pending: boolean;
};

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

type FolderPickerProps = {
  folders: FolderSummary[];
  /** Destination choisie (`null` = Mes documents). */
  value: string | null;
  onChange: (folderId: string | null) => void;
  /** Dossiers interdits (ex. soi + descendants quand on déplace un Folder). */
  blockedIds?: ReadonlySet<string>;
  /** Emplacement actuel de l’élément déplacé. */
  currentId?: string | null;
  markCurrent?: boolean;
  /** Crée un dossier dans le niveau affiché. */
  onCreateFolder?: (
    name: string,
    parentId: string | null,
  ) => void | Promise<void>;
  createPending?: boolean;
  /**
   * `null` = parcours ; sinon actions pour le pied (Retour / Créer).
   * Remplace l’ancien booléen pour éviter une double rangée de boutons.
   */
  onCreateModeChange?: (mode: FolderCreateMode | null) => void;
};

/**
 * Navigateur de dossiers : recherche + parcours par niveaux + fil d’Ariane.
 * La destination = le niveau affiché (pas un `<select>` plat).
 * Créer un dossier = mode du panneau (remplace la liste), pas un bloc sous la liste.
 */
export function FolderPicker({
  folders,
  value,
  onChange,
  blockedIds,
  currentId = null,
  markCurrent = true,
  onCreateFolder,
  createPending = false,
  onCreateModeChange,
}: FolderPickerProps) {
  const listId = useId();
  const searchId = useId();
  const nameId = useId();
  const browseId = value;
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  /** null = premier rendu, pas d’animation. */
  const [slideDir, setSlideDir] = useState<SlideDir | null>(null);
  const [prevValue, setPrevValue] = useState(value);
  const listRef = useRef<HTMLUListElement>(null);
  const createPanelRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const exitCreateLock = useRef(false);
  /** Après fermeture du formulaire : entrée légère de la liste (pas le slide niveau). */
  const listEnterFromCreate = useRef(false);

  // Ajuste le sens du slide quand `value` change (goTo ou création) — pattern React props→state.
  if (value !== prevValue) {
    setPrevValue(value);
    setSlideDir(inferFolderNavDirection(folders, prevValue, value));
  }

  const searching = query.trim().length >= 1;

  // WAAPI : fiable au changement de niveau (les classes CSS + setState sautent souvent l’anim).
  useLayoutEffect(() => {
    if (searching || creating || slideDir == null) return;
    if (listEnterFromCreate.current) return;
    const el = listRef.current;
    if (!el || prefersReducedMotion()) return;

    const fromX = slideDir === 'forward' ? SLIDE_X : `-${SLIDE_X}`;
    animatePanel(
      el,
      { opacity: 0, transform: `translateX(${fromX})` },
      { opacity: 1, transform: 'translateX(0)' },
      SLIDE_MS,
    );
  }, [browseId, slideDir, searching, creating]);

  // Ouverture formulaire (avant) / retour liste (arrière) — même slide que les dossiers.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      if (creating) nameInputRef.current?.focus();
      return;
    }
    if (creating) {
      const el = createPanelRef.current;
      if (!el) return;
      animatePanel(
        el,
        { opacity: 0, transform: `translateX(${SLIDE_X})` },
        { opacity: 1, transform: 'translateX(0)' },
        SLIDE_MS,
      );
      nameInputRef.current?.focus();
      return;
    }
    if (!listEnterFromCreate.current) return;
    listEnterFromCreate.current = false;
    const el = listRef.current;
    if (!el) return;
    animatePanel(
      el,
      { opacity: 0, transform: `translateX(-${SLIDE_X})` },
      { opacity: 1, transform: 'translateX(0)' },
      SLIDE_MS,
    );
  }, [creating]);

  const ancestors = useMemo(
    () => (browseId ? buildFolderAncestors(folders, browseId) : []),
    [folders, browseId],
  );
  const browseFolder = browseId ? folders.find((f) => f.id === browseId) : null;

  const children = useMemo(() => {
    return listChildFolders(folders, browseId).filter(
      (f) => !blockedIds?.has(f.id),
    );
  }, [folders, browseId, blockedIds]);

  const hits = useMemo(() => {
    if (!searching) return [];
    return searchFolders(folders, query).filter((h) => !blockedIds?.has(h.id));
  }, [folders, query, searching, blockedIds]);

  const placeLabel = documentLocationLabel(folders, browseId);
  const isCurrentPlace =
    markCurrent &&
    (currentId === browseId || (currentId == null && browseId == null));

  const exitCreate = useCallback(async () => {
    if (!creating || exitCreateLock.current) return;
    exitCreateLock.current = true;
    const el = createPanelRef.current;
    if (el && !prefersReducedMotion()) {
      try {
        await animatePanel(
          el,
          { opacity: 1, transform: 'translateX(0)' },
          { opacity: 0, transform: `translateX(${SLIDE_X})` },
          SLIDE_MS,
        ).finished;
      } catch {
        /* annulée */
      }
    }
    listEnterFromCreate.current = true;
    setCreating(false);
    setNewName('');
    setCreateError(null);
    exitCreateLock.current = false;
  }, [creating]);

  const handleCreate = useCallback(async () => {
    if (!onCreateFolder) return;
    const name = newName.trim();
    if (!name) {
      setCreateError('Le nom est requis.');
      return;
    }
    setCreateError(null);
    try {
      await onCreateFolder(name, browseId);
      await exitCreate();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Impossible de créer le dossier',
      );
    }
  }, [onCreateFolder, newName, browseId, exitCreate]);

  /** Refs : évite une boucle si le parent recrée onCreateFolder / callbacks à chaque render. */
  const onCreateModeChangeRef = useRef(onCreateModeChange);
  const exitCreateRef = useRef(exitCreate);
  const handleCreateRef = useRef(handleCreate);

  useEffect(() => {
    onCreateModeChangeRef.current = onCreateModeChange;
    exitCreateRef.current = exitCreate;
    handleCreateRef.current = handleCreate;
  });

  useEffect(() => {
    if (!creating) {
      onCreateModeChangeRef.current?.(null);
      return;
    }
    onCreateModeChangeRef.current?.({
      exit: () => void exitCreateRef.current(),
      submit: () => void handleCreateRef.current(),
      canSubmit: newName.trim().length > 0 && !createPending,
      pending: createPending,
    });
  }, [creating, newName, createPending]);

  function goTo(folderId: string | null) {
    if (folderId != null && blockedIds?.has(folderId)) return;
    if (folderId === browseId) {
      setQuery('');
      return;
    }
    onChange(folderId);
    setQuery('');
    void exitCreate();
  }

  const canCreate = Boolean(onCreateFolder) && !searching;

  return (
    <div className="flex flex-col gap-3">
      {!creating ? (
        <div>
          <label
            htmlFor={searchId}
            className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase"
          >
            Chercher un dossier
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
              onChange={(e) => {
                setQuery(e.target.value);
                if (e.target.value.trim().length >= 1) void exitCreate();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault();
              }}
              placeholder="Nom ou chemin…"
              autoComplete="off"
              enterKeyHint="search"
              className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] py-3 pr-3 pl-9 text-base text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)] sm:py-2.5 sm:text-sm"
            />
          </div>
        </div>
      ) : null}

      {!searching ? (
        <div className="flex min-w-0 items-center justify-between gap-2">
          <nav aria-label="Emplacement" className="min-w-0 flex-1">
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-[var(--text-tertiary)]">
              <li>
                <button
                  type="button"
                  onClick={() => goTo(null)}
                  disabled={creating}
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
                    disabled={creating}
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
          {canCreate && !creating ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="shrink-0 cursor-pointer rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-brand)] hover:bg-[var(--background-subtle)]"
            >
              Nouveau dossier
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-default)]"
        role="region"
        aria-label={
          creating
            ? `Nouveau dossier dans ${placeLabel}`
            : searching
              ? 'Résultats de recherche'
              : `Contenu de ${placeLabel}`
        }
      >
        <p className="border-b border-[var(--border-default)] px-3 py-2.5 text-xs text-[var(--text-tertiary)]">
          {creating ? (
            <>
              Nouveau dossier dans{' '}
              <span className="font-medium text-[var(--text-secondary)]">
                {placeLabel}
              </span>
            </>
          ) : searching ? (
            <>
              {hits.length === 0
                ? 'Aucun dossier'
                : `${hits.length} résultat${hits.length > 1 ? 's' : ''}`}
            </>
          ) : (
            <>
              Destination :{' '}
              <span className="font-medium text-[var(--text-secondary)]">
                {placeLabel}
              </span>
              {isCurrentPlace ? ' — actuel' : ''}
            </>
          )}
        </p>

        <div className={`${LIST_HEIGHT} overflow-hidden`}>
          {creating ? (
            <div
              ref={createPanelRef}
              className={`${LIST_HEIGHT} flex flex-col justify-center gap-2 px-4 py-4`}
            >
              <label
                htmlFor={nameId}
                className="block text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase"
              >
                Nom du dossier
                <input
                  ref={nameInputRef}
                  id={nameId}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--action-primary)]"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={200}
                  autoComplete="off"
                  placeholder="Ex. Impôts 2026"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      void exitCreate();
                    }
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleCreate();
                    }
                  }}
                />
              </label>
              {createError ? (
                <p className="text-sm text-[var(--status-error)]" role="alert">
                  {createError}
                </p>
              ) : (
                <p className="text-xs text-[var(--text-tertiary)]">
                  Le dossier sera créé ici, puis sélectionné comme destination.
                </p>
              )}
            </div>
          ) : (
            <ul
              ref={listRef}
              id={listId}
              className={`${LIST_HEIGHT} overflow-y-auto overscroll-contain`}
            >
              {searching ? (
                hits.length === 0 ? (
                  <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                    Aucun dossier ne correspond.
                  </li>
                ) : (
                  hits.map((hit) => {
                    const isCurrent = markCurrent && hit.id === currentId;
                    return (
                      <li
                        key={hit.id}
                        className="border-b border-[var(--border-default)] last:border-b-0"
                      >
                        <button
                          type="button"
                          onClick={() => goTo(hit.id)}
                          className="flex min-h-11 w-full cursor-pointer items-start gap-2 px-3 py-3 text-left hover:bg-[var(--background-subtle)]"
                        >
                          <Folder
                            aria-hidden
                            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--action-primary)]"
                            strokeWidth={1.75}
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-[var(--text-primary)]">
                              {hit.name}
                              {isCurrent ? (
                                <span className="font-normal text-[var(--text-tertiary)]">
                                  {' '}
                                  — actuel
                                </span>
                              ) : null}
                            </span>
                            <span className="block truncate text-xs text-[var(--text-tertiary)]">
                              {hit.label}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })
                )
              ) : children.length === 0 ? (
                <li className="flex h-full items-center justify-center px-3 py-6 text-center text-sm text-[var(--text-tertiary)]">
                  Aucun sous-dossier. Vous pouvez ranger ici.
                </li>
              ) : (
                children.map((folder) => {
                  const hasChildren = folders.some(
                    (f) => f.parentId === folder.id && !blockedIds?.has(f.id),
                  );
                  const isCurrent = markCurrent && folder.id === currentId;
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
                          {isCurrent ? (
                            <span className="font-normal text-[var(--text-tertiary)]">
                              {' '}
                              — actuel
                            </span>
                          ) : null}
                        </span>
                        {hasChildren ? (
                          <ChevronRight
                            aria-hidden
                            className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                            strokeWidth={1.75}
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Valeur pour les lecteurs d’écran / formulaires. */}
      <input type="hidden" name="folderId" value={value ?? ROOT_ID} readOnly />
    </div>
  );
}
