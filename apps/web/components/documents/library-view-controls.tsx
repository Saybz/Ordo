'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ListFilter } from 'lucide-react';
import type { LibraryDocFilter, LibrarySort } from '@/lib/library-view';

const FILTERS: { id: LibraryDocFilter; label: string }[] = [
  { id: 'a_ranger', label: 'À ranger' },
  { id: 'pdf', label: 'PDF' },
  { id: 'image', label: 'Image' },
];

type LibraryViewControlsProps = {
  filter: LibraryDocFilter;
  sort: LibrarySort;
  onFilterChange: (filter: LibraryDocFilter) => void;
  onSortChange: (sort: LibrarySort) => void;
};

function filterLabel(filter: LibraryDocFilter): string | null {
  return FILTERS.find((chip) => chip.id === filter)?.label ?? null;
}

function SortSelect({
  sort,
  onSortChange,
  className = '',
}: {
  sort: LibrarySort;
  onSortChange: (sort: LibrarySort) => void;
  className?: string;
}) {
  return (
    <label
      className={`flex items-center gap-2 text-sm text-[var(--text-secondary)] ${className}`}
    >
      <span className="text-[var(--text-tertiary)]">Trier</span>
      <span className="relative inline-flex min-w-0 flex-1 items-center">
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as LibrarySort)}
          aria-label="Trier"
          className="w-full cursor-pointer appearance-none rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] py-1.5 pr-8 pl-3 text-sm font-medium text-[var(--text-secondary)] outline-none hover:bg-[var(--background-subtle)] focus-visible:border-[var(--action-primary)]"
        >
          <option value="updated_desc">Plus récents</option>
          <option value="name_asc">Nom A → Z</option>
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--icon-default)]"
          strokeWidth={1.75}
        />
      </span>
    </label>
  );
}

function FilterChips({
  filter,
  onFilterChange,
}: {
  filter: LibraryDocFilter;
  onFilterChange: (filter: LibraryDocFilter) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Filtrer les documents"
      className="flex flex-wrap gap-2"
    >
      {FILTERS.map((chip) => {
        const active = filter === chip.id;
        return (
          <button
            key={chip.id}
            type="button"
            aria-pressed={active}
            onClick={() => onFilterChange(active ? 'all' : chip.id)}
            className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              active
                ? 'border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-brand)]'
                : 'border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--text-secondary)] hover:bg-[var(--background-subtle)]'
            }`}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Mobile / tablette : un bouton à côté de la recherche ouvre filtres + tri.
 * Desktop (`lg+`) : chips et tri en ligne.
 */
export function LibraryViewControls({
  filter,
  sort,
  onFilterChange,
  onSortChange,
}: LibraryViewControlsProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const activeFilter = filterLabel(filter);
  const sortActive = sort !== 'updated_desc';
  const hasActive = Boolean(activeFilter) || sortActive;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const triggerLabel = activeFilter
    ? `Filtres, ${activeFilter}${sortActive ? ', tri modifié' : ''}`
    : sortActive
      ? 'Filtres, tri modifié'
      : 'Filtres et tri';

  return (
    <>
      <div ref={rootRef} className="relative shrink-0 lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={triggerLabel}
          title="Filtres et tri"
          onClick={() => setOpen((value) => !value)}
          className={`relative flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-xl border transition-colors ${
            hasActive || open
              ? 'border-[var(--action-primary)] bg-[var(--status-success-subtle)] text-[var(--action-primary)]'
              : 'border-[var(--border-default)] bg-[var(--background-elevated)] text-[var(--icon-default)] hover:bg-[var(--background-subtle)]'
          }`}
        >
          <ListFilter className="h-4 w-4" strokeWidth={1.75} aria-hidden />
          {hasActive ? (
            <span
              className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--action-primary)]"
              aria-hidden
            />
          ) : null}
        </button>
        {open ? (
          <div
            id={panelId}
            role="dialog"
            aria-label="Filtres et tri"
            className="absolute top-full right-0 z-40 mt-2 w-[min(calc(100vw-2rem),18rem)] rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] p-3 shadow-[0_4px_14px_rgb(60_50_40/0.08)]"
          >
            <FilterChips filter={filter} onFilterChange={onFilterChange} />
            <div className="mt-3 border-t border-[var(--border-default)] pt-3">
              <SortSelect sort={sort} onSortChange={onSortChange} />
            </div>
          </div>
        ) : null}
      </div>

      <div className="hidden min-w-0 items-center gap-2 lg:flex lg:flex-1">
        <FilterChips filter={filter} onFilterChange={onFilterChange} />
        <span
          className="mx-1 h-4 w-px shrink-0 bg-[var(--border-default)]"
          aria-hidden
        />
        <SortSelect
          sort={sort}
          onSortChange={onSortChange}
          className="shrink-0"
        />
      </div>
    </>
  );
}
