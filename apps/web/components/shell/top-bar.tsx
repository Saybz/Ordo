'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CirclePlus, LogOut, Mail, Menu, Search, X } from 'lucide-react';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { useAuth } from '@/components/auth-provider';
import { OrdoMark } from '@/components/brand/ordo-mark';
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
  const [askOpen, setAskOpen] = useState(false);
  const mobileAskRef = useRef<HTMLFormElement>(null);

  const onAskPage = pathname === '/demander';
  const mobileAskExpanded = askOpen && !onAskPage;

  function onAsk(event: FormEvent) {
    event.preventDefault();
    const href = askHref(question);
    if (!href) return;
    setQuestion('');
    setAskOpen(false);
    router.push(href);
  }

  function closeAsk() {
    setAskOpen(false);
    setQuestion('');
  }

  useEffect(() => {
    if (!mobileAskExpanded) return;
    const input = mobileAskRef.current?.querySelector('input');
    input?.focus();
  }, [mobileAskExpanded]);

  useEffect(() => {
    if (!mobileAskExpanded) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAskOpen(false);
        setQuestion('');
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileAskExpanded]);

  return (
    <header className="relative z-40 flex h-16 shrink-0 items-center gap-2 border-b border-[var(--border-default)] bg-[var(--background-elevated)] px-4 md:h-20 md:gap-4 md:px-6">
      <button
        type="button"
        aria-label="Ouvrir le menu"
        onClick={onOpenMenu}
        className="-ml-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] md:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden />
      </button>

      {/* Marque : même signe que le chargeur ; libellé Ordo dès md */}
      <div className="flex items-center gap-2">
        <OrdoMark size={32} />
        <span className="hidden text-lg font-semibold text-[var(--text-primary)] md:inline">
          Ordo
        </span>
      </div>

      {/* Desktop : barre Demander toujours visible */}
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

      {/* Mobile : loupe à gauche (après ☰) → barre expansée */}
      {!onAskPage && !mobileAskExpanded ? (
        <button
          type="button"
          aria-label="Demander à Ordo"
          onClick={() => setAskOpen(true)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--ai-default)] hover:bg-[var(--ai-subtle)] md:hidden"
        >
          <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </button>
      ) : null}

      {!onAskPage && mobileAskExpanded ? (
        <div className="flex min-w-0 flex-1 items-center gap-1 md:hidden">
          <form
            ref={mobileAskRef}
            onSubmit={onAsk}
            className="flex min-w-0 flex-1 items-center rounded-full border border-[var(--ai-border)] bg-[var(--background-elevated)] px-3 py-2 text-sm motion-safe:animate-[fadeSlideIn_280ms_ease-out]"
          >
            <button
              type="submit"
              aria-label="Demander"
              className="mr-2 shrink-0 text-[var(--ai-default)]"
            >
              <Search aria-hidden className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <AskHistoryField
              value={question}
              onChange={setQuestion}
              onPick={(picked) => {
                setQuestion('');
                setAskOpen(false);
                const href = askHref(picked);
                if (href) router.push(href);
              }}
              placeholder="Demander à Ordo…"
              label="Demander à Ordo"
              inputClassName="w-full min-w-0 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
            />
          </form>
          <button
            type="button"
            aria-label="Fermer la recherche"
            onClick={closeAsk}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      ) : null}

      {onAskPage || !mobileAskExpanded ? (
        <div className="flex-1 md:hidden" aria-hidden />
      ) : null}

      <div
        className={`ml-auto flex shrink-0 items-center gap-2 md:ml-0 ${mobileAskExpanded ? 'max-md:hidden' : ''}`}
      >
        <ImportButton
          folderId={folderId}
          proposeOnUpload={!folderId}
          onUploaded={onUploaded}
        />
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
      </div>
    </header>
  );
}
