'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';

type LibrarySearchToolbarProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Boutons à droite (créer, filtre, grille…) — masqués quand la recherche mobile est ouverte. */
  trailing: ReactNode;
};

/**
 * Mobile : loupe à gauche qui s’étend (anim) à la place des actions ;
 * `md+` : champ toujours ouvert.
 */
export function LibrarySearchToolbar({
  value,
  onChange,
  placeholder,
  trailing,
}: LibrarySearchToolbarProps) {
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const mobileOpen = expanded || value.trim().length > 0;

  useEffect(() => {
    if (!mobileOpen) return;
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [mobileOpen]);

  function closeMobileSearch() {
    onChange('');
    setExpanded(false);
  }

  return (
    <>
      {/* Mobile : grille animée loupe ↔ champ / actions */}
      <div
        className={`ordo-lib-search mb-4 grid items-center md:hidden ${
          mobileOpen ? 'ordo-lib-search--open' : ''
        }`}
      >
        <div
          className={`ordo-lib-search__field flex h-10 w-full min-w-0 items-center overflow-hidden border border-[var(--border-default)] bg-[var(--background-elevated)] ${
            mobileOpen ? 'rounded-full px-3' : 'rounded-xl'
          }`}
        >
          {mobileOpen ? (
            <>
              <Search
                aria-hidden
                className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                strokeWidth={1.75}
              />
              <input
                ref={inputRef}
                id={`${inputId}-mobile`}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="ordo-lib-search__input ml-2 w-full min-w-0 flex-1 bg-transparent text-sm outline-none focus:outline-none"
              />
              <button
                type="button"
                aria-label="Fermer la recherche"
                title="Fermer"
                onClick={closeMobileSearch}
                className="ordo-lib-search__close inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              </button>
            </>
          ) : (
            <button
              type="button"
              aria-label="Rechercher"
              title="Rechercher"
              onClick={() => setExpanded(true)}
              className="flex h-10 w-10 cursor-pointer items-center justify-center text-[var(--icon-default)] hover:text-[var(--text-primary)]"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            </button>
          )}
        </div>
        <div className="ordo-lib-search__trailing flex min-w-0 items-center justify-end gap-2 overflow-visible">
          {trailing}
        </div>
      </div>

      {/* Desktop / tablette : champ toujours visible */}
      <div className="mb-4 hidden min-w-0 items-center gap-2 md:flex lg:mb-6 lg:gap-3">
        <label
          htmlFor={`${inputId}-desk`}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm lg:w-80 lg:max-w-sm lg:flex-none lg:shrink-0"
        >
          <Search
            aria-hidden
            className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
            strokeWidth={1.75}
          />
          <input
            id={`${inputId}-desk`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-w-0 bg-transparent outline-none focus:outline-none"
          />
        </label>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {trailing}
        </div>
      </div>
    </>
  );
}
