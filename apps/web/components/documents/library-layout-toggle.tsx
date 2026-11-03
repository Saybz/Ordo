'use client';

import { LayoutGrid, List } from 'lucide-react';
import type { LibraryLayout } from '@/lib/library-layout';

type LibraryLayoutToggleProps = {
  layout: LibraryLayout;
  onChange: (layout: LibraryLayout) => void;
};

/** Bascule Liste / Grille — pastille brand qui glisse (~220 ms). */
export function LibraryLayoutToggle({
  layout,
  onChange,
}: LibraryLayoutToggleProps) {
  return (
    <div
      role="group"
      aria-label="Affichage"
      className="ordo-layout-toggle relative flex shrink-0 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-0.5"
    >
      <span
        className={`ordo-layout-toggle__thumb pointer-events-none absolute top-0.5 left-0.5 h-8 w-8 rounded-[10px] bg-[var(--action-primary)] ${
          layout === 'grid' ? 'ordo-layout-toggle__thumb--grid' : ''
        }`}
        aria-hidden
      />
      <button
        type="button"
        aria-pressed={layout === 'list'}
        aria-label="Vue liste"
        title="Liste"
        onClick={() => onChange('list')}
        className={`relative z-[1] flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition-colors duration-200 ${
          layout === 'list'
            ? 'text-[var(--text-on-brand)]'
            : 'text-[var(--icon-default)] hover:bg-[var(--background-subtle)]'
        }`}
      >
        <List className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      </button>
      <button
        type="button"
        aria-pressed={layout === 'grid'}
        aria-label="Vue grille"
        title="Grille"
        onClick={() => onChange('grid')}
        className={`relative z-[1] flex h-8 w-8 cursor-pointer items-center justify-center rounded-[10px] transition-colors duration-200 ${
          layout === 'grid'
            ? 'text-[var(--text-on-brand)]'
            : 'text-[var(--icon-default)] hover:bg-[var(--background-subtle)]'
        }`}
      >
        <LayoutGrid className="h-4 w-4" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
