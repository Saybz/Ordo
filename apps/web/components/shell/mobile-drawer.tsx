'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { DemarcheSummary } from '@ordo/shared-types';
import type { NavCounts } from '@/components/shell/nav-items';
import { SidebarNav } from '@/components/shell/sidebar';

type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
  counts: NavCounts;
  demarches: DemarcheSummary[];
};

/**
 * Mobile : la barre latérale complète en tiroir (Démarches, Corbeille).
 * `<dialog>` natif : Échap, focus piégé et fond inerte sans dépendance.
 */
export function MobileDrawer({
  open,
  onClose,
  counts,
  demarches,
}: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  /** Caché dès `md` : sans fermeture, le fond resterait inerte après une rotation. */
  useEffect(() => {
    if (!open) return;
    const query = window.matchMedia('(min-width: 768px)');
    function onChange(e: MediaQueryListEvent) {
      if (e.matches) onClose();
    }
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [open, onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Menu"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-[var(--background-subtle)] p-0 shadow-xl backdrop:bg-black/40 open:flex open:flex-col md:hidden"
    >
      <div className="flex h-16 shrink-0 items-center justify-between px-4">
        <span className="text-lg font-semibold text-[var(--text-primary)]">
          Ordo
        </span>
        <button
          type="button"
          aria-label="Fermer le menu"
          onClick={onClose}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-selected)]"
        >
          <X className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <SidebarNav
          counts={counts}
          demarches={demarches}
          variant="full"
          onNavigate={onClose}
        />
      </div>
    </dialog>
  );
}
