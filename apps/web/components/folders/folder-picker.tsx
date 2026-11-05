'use client';

import {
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

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
};

/**
 * Navigateur de dossiers : recherche + parcours par niveaux + fil d’Ariane.
 * La destination = le niveau affiché (pas un `<select>` plat).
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
}: FolderPickerProps) {
  const listId = useId();
  const searchId = useId();
  const [browseId, setBrowseId] = useState<string | null>(value);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  /** null = premier rendu, pas d’animation. */
  const [slideDir, setSlideDir] = useState<SlideDir | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const browseIdRef = useRef(browseId);
  browseIdRef.current = browseId;

  useEffect(() => {
    if (value === browseIdRef.current) return;
    setSlideDir(
      inferFolderNavDirection(folders, browseIdRef.current, value),
    );
    setBrowseId(value);
  }, [value, folders]);

  const searching = query.trim().length >= 1;

  // WAAPI : fiable au changement de niveau (les classes CSS + setState sautent souvent l’anim).
  useLayoutEffect(() => {
    if (searching || slideDir == null) return;
    const el = listRef.current;
    if (!el || prefersReducedMotion()) return;

    const fromX = slideDir === 'forward' ? SLIDE_X : `-${SLIDE_X}`;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      [
        { opacity: 0, transform: `translateX(${fromX})` },
        { opacity: 1, transform: 'translateX(0)' },
      ],
      { duration: SLIDE_MS, easing: SLIDE_EASE, fill: 'both' },
    );
  }, [browseId, slideDir, searching]);
  const ancestors = useMemo(
    () => (browseId ? buildFolderAncestors(folders, browseId) : []),
    [folders, browseId],
  );
  const browseFolder = browseId
    ? folders.find((f) => f.id === browseId)
    : null;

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
    (currentId === browseId ||
      (currentId == null && browseId == null));

  function goTo(folderId: string | null, direction?: SlideDir) {
    if (folderId != null && blockedIds?.has(folderId)) return;
    if (folderId === browseIdRef.current) {
      setQuery('');
      return;
    }
    setSlideDir(
      direction ??
        inferFolderNavDirection(folders, browseIdRef.current, folderId),
    );
    setBrowseId(folderId);
    onChange(folderId);
    setQuery('');
    setCreating(false);
    setNewName('');
    setCreateError(null);
  }

  async function handleCreate() {
    if (!onCreateFolder) return;
    const name = newName.trim();
    if (!name) {
      setCreateError('Le nom est requis.');
      return;
    }
    setCreateError(null);
    try {
      await onCreateFolder(name, browseId);
      setCreating(false);
      setNewName('');
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Impossible de créer le dossier',
      );
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor={searchId}
          className="text-sm text-[var(--text-secondary)]"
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
            onChange={(e) => setQuery(e.target.value)}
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

      {!searching ? (
        <nav aria-label="Emplacement" className="min-w-0">
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-xs text-[var(--text-tertiary)]">
            <li>
              <button
                type="button"
                onClick={() => goTo(null, 'back')}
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
                  onClick={() => goTo(folder.id, 'back')}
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
      ) : null}

      <div
        className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--background-default)]"
        role="region"
        aria-label={
          searching ? 'Résultats de recherche' : `Contenu de ${placeLabel}`
        }
      >
        <p className="border-b border-[var(--border-default)] px-3 py-2 text-xs text-[var(--text-tertiary)]">
          {searching ? (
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
                        onClick={() => goTo(hit.id, 'forward')}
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
                      onClick={() => goTo(folder.id, 'forward')}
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
        </div>
      </div>

      {onCreateFolder && !searching ? (
        creating ? (
          <div className="space-y-2 rounded-xl border border-[var(--border-default)] p-3">
            <p className="text-xs text-[var(--text-tertiary)]">
              Dans {placeLabel}
            </p>
            <label className="block text-sm text-[var(--text-secondary)]">
              Nom du dossier
              <input
                className="mt-1.5 w-full rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3 py-2.5 text-sm outline-none focus:border-[var(--action-primary)]"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={200}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setCreating(false);
                    setNewName('');
                    setCreateError(null);
                  }
                }}
              />
            </label>
            {createError ? (
              <p className="text-sm text-[var(--status-error)]" role="alert">
                {createError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="cursor-pointer rounded-xl border border-[var(--border-default)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]"
                onClick={() => {
                  setCreating(false);
                  setNewName('');
                  setCreateError(null);
                }}
              >
                Annuler
              </button>
              <button
                type="button"
                className="cursor-pointer rounded-xl bg-[var(--action-primary)] px-3 py-2 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:opacity-60"
                disabled={createPending || newName.trim().length === 0}
                onClick={() => void handleCreate()}
              >
                {createPending ? 'Création…' : 'Créer'}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="cursor-pointer text-sm font-medium text-[var(--text-brand)] hover:underline"
            onClick={() => setCreating(true)}
          >
            Nouveau dossier ici
          </button>
        )
      ) : null}

      {/* Valeur pour les lecteurs d’écran / formulaires. */}
      <input type="hidden" name="folderId" value={value ?? ROOT_ID} readOnly />
    </div>
  );
}
