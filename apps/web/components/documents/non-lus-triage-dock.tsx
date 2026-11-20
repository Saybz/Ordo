'use client';

import { ChevronRight, FolderInput, Trash2 } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useToastPreferTop } from '@/components/ui/toast-provider';
import { useIsClient } from '@/lib/use-is-client';

type NonLusTriageDockProps = {
  onDelete: () => void;
  onMove: () => void;
  onNext: () => void;
};

/**
 * Dock de triage Non lus — au-dessus des onglets mobile, bas d’écran dès `md`.
 * Portail vers `document.body` : sinon `fixed` est piégé par `ordo-page-enter`
 * (transform) et le dock défile avec le contenu.
 * Toast en haut tant que le dock est monté (pas de chevauchement).
 * Uniquement si la fiche est ouverte avec `?from=/non-lus`.
 */
export function NonLusTriageDock({
  onDelete,
  onMove,
  onNext,
}: NonLusTriageDockProps) {
  const mounted = useIsClient();
  useToastPreferTop();
  if (!mounted) return null;

  return createPortal(
    <div
      role="toolbar"
      aria-label="Triage des non lus"
      className="pointer-events-none fixed inset-x-3 z-[45] mx-auto flex max-w-lg justify-center bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] md:inset-x-0 md:bottom-6 md:left-1/2 md:max-w-md md:-translate-x-1/2"
    >
      <div className="pointer-events-auto flex w-full gap-2 rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)]/95 p-2 shadow-lg backdrop-blur">
        <button
          type="button"
          onClick={onDelete}
          className="inline-flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] px-2 text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error-subtle)] md:h-10"
        >
          <Trash2 aria-hidden className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="truncate">Supprimer</span>
        </button>
        <button
          type="button"
          onClick={onMove}
          className="inline-flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] px-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] md:h-10"
        >
          <FolderInput
            aria-hidden
            className="h-4 w-4 shrink-0"
            strokeWidth={1.75}
          />
          <span className="truncate">Déplacer</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[var(--action-primary)] px-2 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] md:h-10"
        >
          <span className="truncate">Suivant</span>
          <ChevronRight
            aria-hidden
            className="h-4 w-4 shrink-0"
            strokeWidth={1.75}
          />
        </button>
      </div>
    </div>,
    document.body,
  );
}
