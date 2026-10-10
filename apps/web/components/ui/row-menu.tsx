'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EllipsisVertical } from 'lucide-react';

export type RowMenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  /** Ex. `md:hidden` pour une entrée déjà visible ailleurs sur grand écran. */
  className?: string;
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

/** Menu flottant ⋮ d'une ligne de bibliothèque. Se ferme au clic extérieur, sur Échap ou après un choix. */
export function RowMenu({
  label,
  items,
  className = '',
  trigger,
}: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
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
        onClick={() => setOpen((v) => !v)}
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
      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-20 mt-1 min-w-44 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-1 shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                item.tone === 'danger'
                  ? 'text-[var(--status-error)] hover:bg-[var(--status-error-subtle)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]'
              } ${item.className ?? ''}`}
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
