'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { CirclePlus, LogOut, Mail, Menu, Sparkles } from 'lucide-react';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { useAuth } from '@/components/auth-provider';
import { ImportButton } from '@/components/documents/import-button';
import { RowMenu } from '@/components/ui/row-menu';
import { askHref } from '@/lib/ask-sources';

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

export function TopBar({ onUploaded, onOpenMenu }: TopBarProps) {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const folderId = folderIdFromPath(pathname);
  const [question, setQuestion] = useState('');

  const onAskPage = pathname === '/demander';

  function onAsk(event: FormEvent) {
    event.preventDefault();
    const href = askHref(question);
    if (!href) return;
    setQuestion('');
    router.push(href);
  }

  return (
    <header className="flex h-16 items-center gap-3 border-b border-[var(--border-default)] bg-[var(--background-elevated)] px-4 md:h-20 md:gap-4 md:px-6">
      <button
        type="button"
        aria-label="Ouvrir le menu"
        onClick={onOpenMenu}
        className="-ml-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] md:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden />
      </button>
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

      <form
        onSubmit={onAsk}
        className={`relative mx-auto hidden w-full max-w-xl items-center rounded-full border border-[var(--ai-border)] bg-[var(--background-elevated)] px-4 py-2.5 text-sm ${onAskPage ? 'pointer-events-none invisible md:flex' : 'md:flex'}`}
      >
        <button
          type="submit"
          aria-label="Demander"
          className="mr-2 shrink-0 text-[var(--ai-default)]"
        >
          <CirclePlus aria-hidden className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <AskHistoryField
          value={question}
          onChange={setQuestion}
          onPick={(picked) => {
            setQuestion('');
            const href = askHref(picked);
            if (href) router.push(href);
          }}
          placeholder="Demander à Ordo…"
          label="Demander à Ordo"
          inputClassName="w-full bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
        />
      </form>

      <div className="ml-auto md:ml-0">
        <ImportButton
          folderId={folderId}
          proposeOnUpload={!folderId}
          onUploaded={onUploaded}
        />
      </div>

      <RowMenu
        label="Menu du compte"
        className="shrink-0"
        trigger={{
          className:
            'flex cursor-pointer items-center gap-2 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          content: (
            <>
              <span className="hidden md:inline">
                {user?.displayName ?? '…'}
              </span>
              <span
                aria-hidden
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--background-subtle)] text-xs font-medium text-[var(--text-secondary)]"
              >
                {(user?.displayName ?? '?').slice(0, 1).toUpperCase()}
              </span>
            </>
          ),
        }}
        items={[
          {
            label: 'Boîte mail',
            icon: <Mail className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => router.push('/boite'),
          },
          {
            label: 'Se déconnecter',
            icon: <LogOut className="h-4 w-4 shrink-0" aria-hidden />,
            onSelect: () => void signOut(),
          },
        ]}
      />
    </header>
  );
}
