'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { EllipsisVertical } from 'lucide-react';

export type RowMenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
};

type RowMenuProps = {
  /** Nom accessible du déclencheur, ex. « Actions pour Bail ». */
  label: string;
  items: RowMenuItem[];
  className?: string;
  /** Remplace l'icône ⋮ (ex. avatar de la barre du haut). */
  trigger?: { content: ReactNode; className: string };
};

const defaultTriggerClass =
  'flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg md:h-8 md:w-8 text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)] aria-expanded:bg-[var(--background-subtle)]';

const MENU_MS = 160;

/** Menu flottant ⋮ d'une ligne de bibliothèque. Se ferme au clic extérieur, sur Échap ou après un choix. */
export function RowMenu({
  label,
  items,
  className = '',
  trigger,
}: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const [present, setPresent] = useState(false);
  const [entered, setEntered] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  function openMenu() {
    setPresent(true);
    setOpen(true);
    setEntered(false);
  }

  function closeMenu() {
    setOpen(false);
    setEntered(false);
  }

  /** Entrée : peindre fermé, puis ouvrir (sinon pas de transition). */
  useEffect(() => {
    if (!present || !open) return;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setEntered(true));
    });
    return () => cancelAnimationFrame(id);
  }, [present, open]);

  /** Démontage après la sortie. */
  useEffect(() => {
    if (open || !present) return;
    const reduce = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const t = window.setTimeout(() => setPresent(false), reduce ? 0 : MENU_MS);
    return () => window.clearTimeout(t);
  }, [open, present]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) closeMenu();
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeMenu();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={present ? menuId : undefined}
        onClick={() => (open ? closeMenu() : openMenu())}
        className={trigger?.className ?? defaultTriggerClass}
      >
        {trigger?.content ?? (
          <EllipsisVertical
            className="h-4 w-4"
            strokeWidth={1.75}
            aria-hidden
          />
        )}
      </button>
      {present ? (
        <div
          id={menuId}
          role="menu"
          className={`ordo-menu absolute top-full right-0 z-50 mt-1 min-w-44 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-1 shadow-lg ${entered ? 'ordo-menu--in' : ''}`}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                closeMenu();
                item.onSelect();
              }}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                item.tone === 'danger'
                  ? 'text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
