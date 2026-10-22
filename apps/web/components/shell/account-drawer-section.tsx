'use client';

import { useAuth } from '@/components/auth-provider';

type AccountNavHeaderProps = {
  /** `rail` : avatar seul (tablette), nom dès `lg`. `full` : avatar + nom (tiroir). */
  variant: 'rail' | 'full';
};

/** En-tête sidebar / tiroir : avatar + nom. */
export function AccountNavHeader({ variant }: AccountNavHeaderProps) {
  const { user } = useAuth();
  const initial = (user?.displayName ?? '?').slice(0, 1).toUpperCase();
  const name = user?.displayName ?? '…';
  const rail = variant === 'rail';

  return (
    <div
      className={`flex shrink-0 items-center gap-3 ${
        rail
          ? 'mb-3 justify-center px-1 lg:justify-start lg:px-3'
          : 'min-w-0 flex-1 pr-2'
      }`}
    >
      <span
        aria-hidden
        title={rail ? name : undefined}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--background-default)] text-xs font-medium text-[var(--text-secondary)]"
      >
        {initial}
      </span>
      <span
        className={`min-w-0 truncate font-semibold text-[var(--text-primary)] ${
          rail ? 'sr-only text-sm lg:not-sr-only' : 'text-base'
        }`}
      >
        {name}
      </span>
    </div>
  );
}
