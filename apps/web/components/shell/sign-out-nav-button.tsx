'use client';

import { LogOut } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';

type SignOutNavButtonProps = {
  variant: 'rail' | 'full';
  onNavigate?: () => void;
};

/** Pied de sidebar / tiroir, avec la Corbeille. */
export function SignOutNavButton({
  variant,
  onNavigate,
}: SignOutNavButtonProps) {
  const { signOut } = useAuth();
  const rail = variant === 'rail';

  return (
    <button
      type="button"
      title={rail ? 'Se déconnecter' : undefined}
      onClick={() => {
        onNavigate?.();
        void signOut();
      }}
      className={`relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--background-selected)]/60 ${
        rail ? 'justify-center lg:justify-start' : 'justify-start'
      }`}
    >
      <LogOut
        aria-hidden
        className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
        strokeWidth={1.75}
      />
      <span className={rail ? 'sr-only lg:not-sr-only' : undefined}>
        Se déconnecter
      </span>
    </button>
  );
}
