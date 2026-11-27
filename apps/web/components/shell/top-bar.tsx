'use client';

import { useState, type FormEvent } from 'react';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { useAskSubmit } from '@/components/ask/ask-inline-dock';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { useAuth } from '@/components/auth-provider';
import { ImportButton } from '@/components/documents/import-button';
import { mobileShellTitle } from '@/components/shell/nav-items';
import { useLibrarySelection } from '@/lib/use-library-selection';

type TopBarProps = {
  onUploaded?: () => void;
  /** Mobile : ouvre le tiroir de navigation. */
  onOpenMenu: () => void;
};

/** Extrait l’id Folder depuis `/folders/:id` (sinon undefined = upload à la racine). */
function folderIdFromPath(pathname: string): string | undefined {
  const match = pathname.match(/^\/folders\/([^/]+)\/?$/);
  return match?.[1];
}

/**
 * Barre du haut : md+ Demander au centre ; mobile = ☰ + titre de page + Importer
 * (Demander est le bouton central de la bottom nav).
 */
export function TopBar({ onUploaded, onOpenMenu }: TopBarProps) {
  const { user } = useAuth();
  const pathname = usePathname();
  const ask = useAskSubmit();
  const selection = useLibrarySelection();
  const folderId = folderIdFromPath(pathname);
  const shellTitle = mobileShellTitle(pathname);
  const [question, setQuestion] = useState('');
  const onAskPage = pathname === '/demander';
  const canImport = user?.role !== 'demo';

  function onAsk(event: FormEvent) {
    event.preventDefault();
    if (question.trim().length < 2) return;
    ask(question);
    setQuestion('');
  }

  return (
    <header className="relative z-40 flex h-16 shrink-0 items-center gap-2 border-b border-[var(--border-default)] bg-[var(--background-default)] px-4 md:h-20 md:gap-4 md:px-6">
      <button
        type="button"
        aria-label="Ouvrir le menu"
        onClick={onOpenMenu}
        className="-ml-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] md:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden />
      </button>

      <div className="hidden items-center gap-2 md:flex">
        <OrdoMark size={32} />
        <span className="text-lg font-semibold text-[var(--text-primary)]">
          Ordo
        </span>
      </div>

      <form
        onSubmit={onAsk}
        className={`relative mx-auto hidden h-12 w-full max-w-xl items-center gap-1 rounded-full border border-[var(--action-primary)] bg-[var(--background-elevated)] pr-1.5 pl-1.5 text-sm ${onAskPage ? 'pointer-events-none invisible md:flex' : 'md:flex'}`}
      >
        <button
          type="submit"
          aria-label="Demander"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--action-primary)]"
        >
          <OrdoMark size={22} />
        </button>
        <AskHistoryField
          value={question}
          onChange={setQuestion}
          onPick={(picked) => {
            ask(picked);
            setQuestion('');
          }}
          placeholder="Demander à Ordo…"
          label="Demander à Ordo"
          inputClassName="h-9 w-full min-w-0 bg-transparent text-sm leading-9 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
        />
      </form>

      {shellTitle ? (
        <p className="pointer-events-none absolute inset-x-0 truncate px-14 text-center text-base font-semibold text-[var(--text-primary)] md:hidden">
          {shellTitle}
        </p>
      ) : null}

      <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
        {canImport ? (
          <ImportButton
            folderId={folderId}
            proposeOnUpload={!folderId}
            disabled={selection.active}
            onUploaded={onUploaded}
          />
        ) : null}
      </div>
    </header>
  );
}
