'use client';

import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';

type CreateDemarcheSidebarButtonProps = {
  /** Tiroir mobile : pas de survol fiable → toujours visible. */
  alwaysVisible?: boolean;
  onNavigate?: () => void;
};

/** « + » à côté du titre Démarches → page liste avec création ouverte. */
export function CreateDemarcheSidebarButton({
  alwaysVisible = false,
  onNavigate,
}: CreateDemarcheSidebarButtonProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      aria-label="Nouvelle démarche"
      title="Nouvelle démarche"
      onClick={() => {
        onNavigate?.();
        router.push('/demarches?nouvelle=1');
      }}
      className={`inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--icon-default)] hover:bg-[var(--background-selected)] hover:text-[var(--text-brand)] focus-visible:opacity-100 ${
        alwaysVisible
          ? 'opacity-100'
          : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
      }`}
    >
      <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
    </button>
  );
}
