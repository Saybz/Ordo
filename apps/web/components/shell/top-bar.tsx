'use client';

import { usePathname } from 'next/navigation';
import { CirclePlus, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { ImportButton } from '@/components/documents/import-button';

type TopBarProps = {
  onUploaded?: () => void;
};

/** Extrait l’id Folder depuis `/folders/:id` (sinon undefined = upload à la racine). */
function folderIdFromPath(pathname: string): string | undefined {
  const match = pathname.match(/^\/folders\/([^/]+)\/?$/);
  return match?.[1];
}

export function TopBar({ onUploaded }: TopBarProps) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const folderId = folderIdFromPath(pathname);

  return (
    <header className="flex h-16 items-center gap-3 border-b border-[var(--border-default)] bg-[var(--background-elevated)] px-4 md:h-20 md:gap-4 md:px-6">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--action-primary)] text-[var(--text-on-brand)]"
        >
          <Sparkles className="h-4 w-4" strokeWidth={2} />
        </span>
        <span className="text-lg font-semibold text-[var(--text-primary)]">
          Ordo
        </span>
      </div>

      <div className="mx-auto hidden w-full max-w-xl items-center rounded-full md:flex border border-[var(--ai-border)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm text-[var(--text-tertiary)]">
        <CirclePlus
          aria-hidden
          className="mr-2 h-4 w-4 shrink-0 text-[var(--ai-default)]"
          strokeWidth={1.75}
        />
        Demander à Ordo…
      </div>

      <div className="ml-auto md:ml-0">
        <ImportButton folderId={folderId} onUploaded={onUploaded} />
      </div>

      <button
        type="button"
        onClick={() => void signOut()}
        className="flex shrink-0 cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        title="Se déconnecter"
      >
        <span className="hidden md:inline">{user?.displayName ?? '…'}</span>
        <span className="sr-only md:hidden">Se déconnecter</span>
        <span
          aria-hidden
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--background-subtle)] text-xs font-medium text-[var(--text-secondary)]"
        >
          {(user?.displayName ?? '?').slice(0, 1).toUpperCase()}
        </span>
      </button>
    </header>
  );
}
