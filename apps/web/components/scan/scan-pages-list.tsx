'use client';

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { ChevronDown, ChevronUp, GripVertical, Trash2 } from 'lucide-react';
import { useMemo, type Ref } from 'react';
import { mergeRefs } from '@/components/documents/library-dnd';
import { tapHaptic } from '@/lib/haptic';

type ScanPageItem = {
  id: string;
  previewUrl: string;
};

type ScanPagesListProps = {
  pages: ScanPageItem[];
  onMove: (from: number, to: number) => void;
  onRemove: (id: string) => void;
};

/**
 * Liste des pages scannées : réordonnancement tactile (dnd-kit) + boutons ↑↓.
 * Le DnD HTML5 ne marche pas sur mobile ; la poignée porte les listeners.
 */
export function ScanPagesList({ pages, onMove, onRemove }: ScanPagesListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 },
    }),
    useSensor(KeyboardSensor),
  );

  const ids = useMemo(() => pages.map((p) => p.id), [pages]);

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0 || from === to) return;
    tapHaptic();
    onMove(from, to);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Pour réordonner, maintenez la poignée puis glissez. ' +
            'Au clavier : espace pour soulever, flèches, espace pour déposer. ' +
            'Sinon utilisez Monter ou Descendre.',
        },
        announcements: {
          onDragStart() {
            return 'Page soulevée. Glissez sur une autre page.';
          },
          onDragOver() {
            return 'Sur une autre page.';
          },
          onDragEnd() {
            return 'Ordre mis à jour.';
          },
          onDragCancel() {
            return 'Réordonnancement annulé.';
          },
        },
      }}
    >
      <ul className="flex flex-col gap-3">
        {pages.map((page, index) => (
          <ScanPageRow
            key={page.id}
            page={page}
            index={index}
            total={pages.length}
            onMoveUp={() => onMove(index, index - 1)}
            onMoveDown={() => onMove(index, index + 1)}
            onRemove={() => onRemove(page.id)}
          />
        ))}
      </ul>
    </DndContext>
  );
}

function ScanPageRow({
  page,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  page: ScanPageItem;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    transform,
    isDragging,
  } = useDraggable({ id: page.id });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: page.id });
  const setRef = mergeRefs(setDragRef, setDropRef);

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 20 as const,
      }
    : undefined;

  return (
    <li
      ref={setRef as Ref<HTMLLIElement>}
      style={style}
      className={`flex items-center gap-2 rounded-2xl border bg-[var(--background-elevated)] p-3 transition-colors ${
        isDragging
          ? 'border-[var(--action-primary)] opacity-90 shadow-lg'
          : isOver
            ? 'border-[var(--action-primary)]'
            : 'border-[var(--border-default)]'
      }`}
    >
      <button
        type="button"
        aria-label={`Réordonner la page ${index + 1}`}
        className="flex h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[var(--text-tertiary)] active:cursor-grabbing hover:bg-[var(--background-subtle)]"
        style={{ touchAction: 'none' }}
        {...listeners}
        {...attributes}
      >
        <GripVertical className="h-5 w-5" strokeWidth={1.75} aria-hidden />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={page.previewUrl}
        alt=""
        draggable={false}
        className="pointer-events-none h-16 w-12 shrink-0 rounded-md object-cover"
      />
      <span className="min-w-0 flex-1 text-sm font-medium text-[var(--text-primary)]">
        Page {index + 1}
      </span>
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          aria-label={`Monter la page ${index + 1}`}
          disabled={index === 0}
          onClick={() => {
            tapHaptic();
            onMoveUp();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronUp className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Descendre la page ${index + 1}`}
          disabled={index >= total - 1}
          onClick={() => {
            tapHaptic();
            onMoveDown();
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronDown className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Supprimer la page ${index + 1}`}
          onClick={onRemove}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </li>
  );
}
