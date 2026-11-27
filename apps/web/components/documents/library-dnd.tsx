'use client';

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  useDndContext,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DraggableAttributes,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { snapCenterToCursor } from '@dnd-kit/modifiers';
import { File as FileIcon, Folder } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import type { FolderSummary } from '@ordo/shared-types';
import { useToast } from '@/components/ui/toast-provider';
import { updateDocument } from '@/lib/api/documents';
import { updateFolder } from '@/lib/api/folders';
import { documentLocationLabel, isValidLibraryDrop } from '@/lib/folders-tree';
import { tapHaptic, warnHaptic } from '@/lib/haptic';
import {
  libraryDragId,
  libraryDropId,
  parseLibraryDragData,
  parseLibraryDropData,
  type LibraryDragData,
  type LibraryDropData,
} from '@/lib/library-dnd';
import { useModalOpen } from '@/lib/modal-open';

const dndA11y = {
  screenReaderInstructions: {
    draggable:
      'Pour déplacer un élément, maintenez-le puis glissez-le sur un dossier. ' +
      'Au clavier : espace ou entrée pour soulever, flèches pour viser un dossier, espace ou entrée pour déposer, Échap pour annuler. ' +
      'Alternative accessible : menu Actions, Déplacer vers…',
  },
  announcements: {
    onDragStart({ active }: { active: { data: { current?: unknown } } }) {
      const data = parseLibraryDragData(active.data.current);
      if (!data) return 'Déplacement commencé.';
      return `Soulevé : « ${dragLabel(data)} ». Glissez sur un dossier, ou Échap pour annuler. Alternative : menu Déplacer vers…`;
    },
    onDragOver({ over }: { over: { data: { current?: unknown } } | null }) {
      const drop = parseLibraryDropData(over?.data.current);
      if (!drop) return 'Hors d’une zone de dépôt.';
      if (drop.kind === 'root') {
        return 'Sur Mes documents. Relâchez pour ranger à la racine.';
      }
      return 'Sur un dossier. Relâchez pour y ranger.';
    },
    onDragEnd({ over }: { over: { id: string | number } | null }) {
      if (over) return 'Élément déposé.';
      return 'Déplacement annulé.';
    },
    onDragCancel() {
      return 'Déplacement annulé.';
    },
  },
} as const;

type DragListeners = ReturnType<typeof useDraggable>['listeners'];

type LibraryDndContextValue = {
  allFolders: FolderSummary[];
  pendingId: string | null;
  enabled: boolean;
  /** Élément en cours de glisse (null = hors session). */
  activeDrag: LibraryDragData | null;
  /** Cible sous le pointeur, si valide. */
  overDrop: LibraryDropData | null;
};

const LibraryDndCtx = createContext<LibraryDndContextValue | null>(null);

export function useLibraryDnd(): LibraryDndContextValue | null {
  return useContext(LibraryDndCtx);
}

export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === 'function') ref(node);
      else ref.current = node;
    }
  };
}

/** Uniquement sous le pointeur : la hitbox visible = la zone active. */
const collisionDetection: CollisionDetection = (args) => pointerWithin(args);

type LibraryDndProviderProps = {
  allFolders: FolderSummary[];
  onMoved: () => void | Promise<void>;
  /** Désactiver pendant le mode sélection (évite conflit scroll / coches). */
  enabled?: boolean;
  children: ReactNode;
};

function dragLabel(data: LibraryDragData): string {
  return data.kind === 'document' ? data.title : data.name;
}

function dropLabel(drop: LibraryDropData, folders: FolderSummary[]): string {
  if (drop.kind === 'root') return 'Mes documents';
  return folders.find((f) => f.id === drop.folderId)?.name ?? 'ce dossier';
}

/** Capte drag → PATCH. Pas d’optimistic layout (évite le jump). */
export function LibraryDndProvider({
  allFolders,
  onMoved,
  enabled = true,
  children,
}: LibraryDndProviderProps) {
  const toast = useToast();
  const modalOpen = useModalOpen();
  const dndOn = enabled && !modalOpen;
  const [active, setActive] = useState<LibraryDragData | null>(null);
  const [overDrop, setOverDrop] = useState<LibraryDropData | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');

  // Toujours les 2 capteurs (taille fixe pour useSensors). Coupure réelle via
  // `dndOn` → useDraggable disabled + pas de listeners sur les lignes.
  const mouse = useSensor(MouseSensor, {
    activationConstraint: { distance: 8 },
  });
  const keyboard = useSensor(KeyboardSensor);
  const sensors = useSensors(mouse, keyboard);

  useEffect(() => {
    if (dndOn) return;
    void Promise.resolve().then(() => {
      setActive(null);
      setOverDrop(null);
    });
  }, [dndOn]);

  const ctxValue = useMemo<LibraryDndContextValue>(
    () => ({
      allFolders,
      pendingId,
      enabled: dndOn,
      activeDrag: dndOn ? active : null,
      overDrop: dndOn ? overDrop : null,
    }),
    [allFolders, pendingId, dndOn, active, overDrop],
  );

  const onDragStart = useCallback((event: DragStartEvent) => {
    const data = parseLibraryDragData(event.active.data.current);
    setActive(data);
    setOverDrop(null);
    // Coupe le focus navigateur (anneau / ⋯ focus-within) : le fantôme porte l’UI.
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
    // Retour « soulevé » (Android) — iOS ignore souvent vibrate.
    tapHaptic(18);
    if (data) {
      setAnnounce(
        `Déplacement de « ${dragLabel(data)} ». Déposez sur un dossier mis en évidence, Échap pour annuler.`,
      );
    }
  }, []);

  const onDragOver = useCallback(
    (event: DragOverEvent) => {
      const drop = parseLibraryDropData(event.over?.data.current);
      const drag = parseLibraryDragData(event.active.data.current);
      if (!drag || !drop || !isValidLibraryDrop(drag, drop, allFolders)) {
        setOverDrop(null);
        return;
      }
      setOverDrop(drop);
      setAnnounce(
        `Sur « ${dropLabel(drop, allFolders)} ». Relâchez pour ranger.`,
      );
    },
    [allFolders],
  );

  const onDragCancel = useCallback(() => {
    setActive(null);
    setOverDrop(null);
    setAnnounce('Déplacement annulé.');
  }, []);

  const onDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const drag = parseLibraryDragData(event.active.data.current);
      const drop = parseLibraryDropData(event.over?.data.current);
      setActive(null);
      setOverDrop(null);
      if (!drag || !drop) {
        setAnnounce('Déplacement annulé.');
        return;
      }
      if (!isValidLibraryDrop(drag, drop, allFolders)) {
        setAnnounce('Cible impossible.');
        return;
      }

      const targetId = drop.kind === 'root' ? null : drop.folderId;
      const previousId =
        drag.kind === 'document' ? drag.folderId : drag.parentId;
      const label = documentLocationLabel(allFolders, targetId);
      const previousLabel = documentLocationLabel(allFolders, previousId);
      setPendingId(drag.id);
      try {
        if (drag.kind === 'document') {
          await updateDocument(drag.id, { folderId: targetId });
        } else {
          await updateFolder(drag.id, { parentId: targetId });
        }
        tapHaptic();
        const name =
          drag.kind === 'document'
            ? `« ${drag.title} »`
            : `Dossier « ${drag.name} »`;
        toast({
          message: `${name} déplacé vers ${label}`,
          action: {
            label: 'Annuler',
            onSelect: async () => {
              try {
                if (drag.kind === 'document') {
                  await updateDocument(drag.id, { folderId: previousId });
                } else {
                  await updateFolder(drag.id, { parentId: previousId });
                }
                tapHaptic();
                toast({
                  message: `${name} remis dans ${previousLabel}`,
                });
                setAnnounce(`Annulé. Remis dans ${previousLabel}.`);
                await onMoved();
              } catch (err) {
                warnHaptic();
                toast({
                  message:
                    err instanceof Error
                      ? err.message
                      : "Impossible d'annuler le déplacement",
                });
              }
            },
          },
        });
        setAnnounce(`Déplacé vers ${label}. Annuler disponible.`);
        await onMoved();
      } catch (err) {
        warnHaptic();
        const msg =
          err instanceof Error ? err.message : 'Déplacement impossible';
        toast({ message: msg });
        setAnnounce(msg);
      } finally {
        setPendingId(null);
      }
    },
    [allFolders, onMoved, toast],
  );

  return (
    <LibraryDndCtx.Provider value={ctxValue}>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        accessibility={dndA11y}
        autoScroll
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragCancel={onDragCancel}
        onDragEnd={(e) => {
          void onDragEnd(e);
        }}
      >
        <div
          className={active ? 'ordo-library-dnd-session' : undefined}
          data-library-dnd={active ? 'dragging' : undefined}
        >
          {children}
        </div>
        <DragOverlay
          dropAnimation={null}
          zIndex={80}
          modifiers={[snapCenterToCursor]}
        >
          {active ? <LibraryDragGhost data={active} /> : null}
        </DragOverlay>
        <div className="sr-only" aria-live="assertive" aria-atomic="true">
          {announce}
        </div>
      </DndContext>
    </LibraryDndCtx.Provider>
  );
}

/** Fantôme sous le curseur : grosse icône type Finder + nom. */
function LibraryDragGhost({ data }: { data: LibraryDragData }) {
  const isFolder = data.kind === 'folder';
  const label = dragLabel(data);

  return (
    <div className="ordo-library-drag-ghost pointer-events-none flex w-[6.25rem] flex-col items-center gap-1.5">
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-default)] shadow-[0_10px_28px_rgba(40,32,24,0.18)] ${
          isFolder
            ? 'bg-[var(--background-elevated)]'
            : 'bg-[var(--status-success-subtle)]'
        }`}
      >
        {isFolder ? (
          <Folder
            fill="currentColor"
            strokeWidth={0}
            className="h-10 w-10 text-[var(--action-primary)]"
            aria-hidden
          />
        ) : (
          <FileIcon
            size={28}
            strokeWidth={1.5}
            className="text-[var(--icon-brand)]"
            aria-hidden
          />
        )}
      </div>
      <span className="line-clamp-2 max-w-full rounded-md bg-[var(--background-elevated)]/95 px-1.5 py-0.5 text-center text-[11px] font-semibold leading-tight text-[var(--text-primary)] shadow-[0_1px_4px_rgba(40,32,24,0.12)]">
        {label}
      </span>
    </div>
  );
}

export type LibraryItemDragBind = {
  setNodeRef: (node: HTMLElement | null) => void;
  attributes: DraggableAttributes;
  listeners: DragListeners;
  isDragging: boolean;
  isPending: boolean;
  /** Cible valide pendant la session (pas encore survolée). */
  isDropCandidate: boolean;
  /** Pointeur au-dessus de cette cible. */
  isDropTarget: boolean;
  /** Élément non déposable pendant la session (à atténuer). */
  isNonTarget: boolean;
};

/** Document : draggable seulement. */
export function useLibraryDocumentDrag(
  data: Extract<LibraryDragData, { kind: 'document' }>,
  disabled = false,
): LibraryItemDragBind {
  const dnd = useLibraryDnd();
  const isPending = dnd?.pendingId === data.id;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: libraryDragId(data),
    data,
    disabled: disabled || !dnd?.enabled || isPending,
  });
  const session = Boolean(dnd?.activeDrag);
  return {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
    isPending,
    isDropCandidate: false,
    isDropTarget: false,
    isNonTarget: session && !isDragging,
  };
}

/** Folder : draggable + droppable sur le même nœud. */
export function useLibraryFolderItem(
  data: Extract<LibraryDragData, { kind: 'folder' }>,
  disabled = false,
): LibraryItemDragBind {
  const dnd = useLibraryDnd();
  const { active } = useDndContext();
  const isPending = dnd?.pendingId === data.id;
  const dropData: LibraryDropData = { kind: 'folder', folderId: data.id };
  const drag = parseLibraryDragData(active?.data.current);
  const session = Boolean(drag);
  const canDrop =
    Boolean(dnd?.enabled) &&
    drag != null &&
    drag.id !== data.id &&
    isValidLibraryDrop(drag, dropData, dnd?.allFolders ?? []);

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: libraryDragId(data),
    data,
    disabled: disabled || !dnd?.enabled || isPending,
  });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: libraryDropId(dropData),
    data: dropData,
    disabled: !canDrop,
  });

  return {
    setNodeRef: mergeRefs(setDragRef, setDropRef),
    attributes,
    listeners,
    isDragging,
    isPending,
    isDropCandidate: canDrop,
    isDropTarget: isOver && canDrop,
    isNonTarget: session && !isDragging && !canDrop,
  };
}

type LibraryDropTargetProps = {
  data: LibraryDropData;
  className?: string;
  children: ReactNode;
};

/** Cible hors liste (fil d’Ariane, racine) — hitbox élargie pendant le drag. */
export function LibraryDropTarget({
  data,
  className = '',
  children,
}: LibraryDropTargetProps) {
  const dnd = useLibraryDnd();
  const { active } = useDndContext();
  const drag = parseLibraryDragData(active?.data.current);
  const canDrop =
    Boolean(dnd?.enabled) &&
    drag != null &&
    isValidLibraryDrop(drag, data, dnd?.allFolders ?? []);

  const { setNodeRef, isOver } = useDroppable({
    id: libraryDropId(data),
    data,
    disabled: !canDrop,
  });

  const idle = canDrop && !isOver;
  const hot = isOver && canDrop;

  return (
    <span
      ref={setNodeRef}
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 transition-[background-color,box-shadow,color] duration-100 ${
        idle ? 'ordo-library-drop-candidate' : ''
      } ${hot ? 'ordo-library-drop-hot' : ''} ${className}`}
    >
      {children}
      {hot ? <span className="sr-only"> — déposer ici</span> : null}
    </span>
  );
}

/** Libellé visible « Déposer » sur une cible chaude (liste / grille). */
export function LibraryDropHereHint({
  show,
  className = 'top-1.5 right-1.5',
}: {
  show: boolean;
  className?: string;
}) {
  if (!show) return null;
  return (
    <span
      className={`ordo-library-drop-here pointer-events-none absolute z-20 rounded-full bg-[var(--action-primary)] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--text-on-brand)] uppercase shadow-[0_2px_8px_rgba(40,32,24,0.18)] ${className}`}
      aria-hidden
    >
      Déposer
    </span>
  );
}
