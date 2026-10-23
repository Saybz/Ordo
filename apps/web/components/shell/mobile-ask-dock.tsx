'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { askContextFromPathname } from '@/lib/ask-context';
import { askHref } from '@/lib/ask-sources';
import { tapHaptic } from '@/lib/haptic';

type MobileAskDockProps = {
  open: boolean;
  onClose: () => void;
};

/**
 * Barre « Demander » au-dessus des onglets : glisse depuis le bas.
 * Historique ouvert vers le haut (au-dessus du champ), dans la page.
 */
export function MobileAskDock({ open, onClose }: MobileAskDockProps) {
  const router = useRouter();
  const pathname = usePathname();
  const askContext = askContextFromPathname(pathname);
  const [question, setQuestion] = useState('');
  const inputHostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      inputHostRef.current?.querySelector('input')?.focus();
    }, 40);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setQuestion('');
        onClose();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  function onAsk(event: FormEvent) {
    event.preventDefault();
    const href = askHref(question, askContext);
    if (!href) return;
    tapHaptic();
    setQuestion('');
    onClose();
    router.push(href);
  }

  function closeDock() {
    setQuestion('');
    onClose();
  }

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Fermer Demander"
        tabIndex={-1}
        onClick={closeDock}
        className="fixed inset-0 z-[45] cursor-default border-0 bg-black/25 md:hidden ordo-ask-scrim-in"
      />
      <div
        className="pointer-events-none fixed inset-x-3 z-[55] mx-auto max-w-sm md:hidden bottom-[calc(env(safe-area-inset-bottom)+7rem)]"
        role="search"
      >
        <form
          onSubmit={onAsk}
          className="pointer-events-auto flex h-12 items-center gap-1 rounded-full border border-[var(--action-primary)] bg-[var(--background-elevated)] pr-1.5 pl-1.5 shadow-lg ordo-ask-dock-in"
        >
          <button
            type="submit"
            aria-label="Demander à Ordo"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--action-primary)]"
          >
            <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </button>
          <div
            ref={inputHostRef}
            className="flex h-9 min-w-0 flex-1 items-center"
          >
            <AskHistoryField
              value={question}
              onChange={setQuestion}
              onPick={(picked) => {
                const href = askHref(picked, askContext);
                if (!href) return;
                tapHaptic();
                setQuestion('');
                onClose();
                router.push(href);
              }}
              placeholder="Demander à Ordo…"
              label="Demander à Ordo"
              listPlacement="above"
              inputClassName="h-9 w-full min-w-0 bg-transparent text-sm leading-9 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
            />
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={closeDock}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--icon-default)] hover:bg-[var(--background-subtle)]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </button>
        </form>
      </div>
    </>
  );
}
