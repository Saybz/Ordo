'use client';

import { useAuth } from '@/components/auth-provider';

type AccountNavHeaderProps = {
  /**
   * `rail` : sidebar desktop/tablette — rappel discret (pied, près de Se déconnecter).
   * `full` : tiroir mobile — un cran plus présent (en-tête du panneau).
   */
  variant: 'rail' | 'full';
};

/** Identité du compte : pas une action (pas de hover « bouton »). */
export function AccountNavHeader({ variant }: AccountNavHeaderProps) {
  const { user } = useAuth();
  const initial = (user?.displayName ?? '?').slice(0, 1).toUpperCase();
  const name = user?.displayName ?? '…';
  const rail = variant === 'rail';

  return (
    <div
      className={`flex shrink-0 items-center ${
        rail
          ? 'mb-1 justify-center gap-2 px-1 py-1.5 lg:justify-start lg:px-3'
          : 'min-w-0 flex-1 gap-2.5 pr-2'
      }`}
    >
      <span
        aria-hidden
        title={rail ? name : undefined}
        className={`flex shrink-0 items-center justify-center rounded-full font-medium ${
          rail
            ? 'h-7 w-7 bg-[var(--background-default)]/80 text-[10px] text-[var(--text-tertiary)]'
            : 'h-8 w-8 bg-[var(--background-default)] text-xs text-[var(--text-secondary)]'
        }`}
      >
        {initial}
      </span>
      <span
        className={`min-w-0 truncate ${
          rail
            ? 'sr-only text-xs font-normal text-[var(--text-tertiary)] lg:not-sr-only'
            : 'text-sm font-medium text-[var(--text-secondary)]'
        }`}
      >
        {name}
      </span>
    </div>
  );
}
