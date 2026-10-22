'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { DemarcheSummary } from '@ordo/shared-types';
import { AccountNavHeader } from '@/components/shell/account-drawer-section';
import type { NavCounts } from '@/components/shell/nav-items';
import { SidebarNav } from '@/components/shell/sidebar';

type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
  counts: NavCounts;
  demarches: DemarcheSummary[];
};

const DRAWER_MS = 280;

/**
 * Mobile : menu secondaire (Favoris, Boîte, Démarches, Corbeille, déconnexion).
 * Les quatre onglets du quotidien restent dans la bottom nav.
 * `<dialog>` plein écran transparent ; le panneau et le fond s’animent en CSS.
 */
export function MobileDrawer({
  open,
  onClose,
  counts,
  demarches,
}: MobileDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [entered, setEntered] = useState(false);
  const closingRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      closingRef.current = false;
      if (!dialog.open) dialog.showModal();
      // Deux frames : peindre hors écran, puis glisser (sinon pas de transition).
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        setEntered(false);
        inner = requestAnimationFrame(() => setEntered(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }

    if (!dialog.open) return;

    closingRef.current = true;
    const slide = requestAnimationFrame(() => setEntered(false));
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const ms = reduce ? 0 : DRAWER_MS;
    const t = window.setTimeout(() => {
      if (dialog.open) dialog.close();
      closingRef.current = false;
    }, ms);
    return () => {
      cancelAnimationFrame(slide);
      window.clearTimeout(t);
    };
  }, [open]);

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
        if (!closingRef.current) onClose();
      }}
      onClose={() => {
        if (!closingRef.current) onClose();
      }}
      className="ordo-drawer-dialog m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 open:flex md:hidden"
    >
      <button
        type="button"
        aria-label="Fermer le menu"
        tabIndex={-1}
        onClick={() => {
          if (!closingRef.current) onClose();
        }}
        className={`ordo-drawer-backdrop absolute inset-0 cursor-default border-0 ${entered ? 'ordo-drawer-backdrop--in' : ''}`}
      />
      <div
        className={`ordo-drawer-panel relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-[var(--background-subtle)] shadow-xl ${entered ? 'ordo-drawer-panel--in' : ''}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 px-4">
          <AccountNavHeader variant="full" />
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-selected)]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col px-3 pt-2 pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
          <SidebarNav
            counts={counts}
            demarches={demarches}
            variant="full"
            hideTabItems
            onNavigate={onClose}
          />
        </div>
      </div>
    </dialog>
  );
}
