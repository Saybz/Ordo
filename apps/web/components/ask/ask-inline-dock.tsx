'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import type { AskContext } from '@ordo/shared-types';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { DemoLimitHint } from '@/components/ask/demo-limit-notice';
import { AskSessionBody, useAskSession } from '@/components/ask/ask-session';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { useAuth } from '@/components/auth-provider';
import { useToast } from '@/components/ui/toast-provider';
import { askContextFromPathname } from '@/lib/ask-context';
import { askHref } from '@/lib/ask-sources';
import { tapHaptic } from '@/lib/haptic';

type AskInlineOpen = {
  question: string;
  context?: AskContext;
  /** Force un nouvel appel même si la question est identique. */
  nonce: number;
};

type AskInlineApi = {
  open: (input: Omit<AskInlineOpen, 'nonce'>) => void;
  close: () => void;
};

const AskInlineContext = createContext<AskInlineApi | null>(null);

/** Ouvre le dock Demander sur place (hors `/demander`). */
export function useAskInline(): AskInlineApi {
  const api = useContext(AskInlineContext);
  if (!api) {
    throw new Error('useAskInline must be used inside AskInlineProvider');
  }
  return api;
}

export function AskInlineProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AskInlineOpen | null>(null);
  const nonce = useRef(0);
  const pathname = usePathname();
  const pathWhenOpened = useRef<string | null>(null);

  const open = useCallback(
    (input: Omit<AskInlineOpen, 'nonce'>) => {
      const question = input.question.trim();
      if (question.length < 2) return;
      tapHaptic();
      nonce.current += 1;
      pathWhenOpened.current = pathname;
      setSession({ question, context: input.context, nonce: nonce.current });
    },
    [pathname],
  );

  const close = useCallback(() => {
    pathWhenOpened.current = null;
    setSession(null);
  }, []);

  /** Filet : une navigation sous le panneau (lien oublié) le ferme. */
  useEffect(() => {
    if (!session || pathWhenOpened.current == null) return;
    if (pathname !== pathWhenOpened.current) close();
  }, [pathname, session, close]);

  return (
    <AskInlineContext.Provider value={{ open, close }}>
      {children}
      {session ? (
        <AskInlineDock
          key={session.nonce}
          initialQuestion={session.question}
          context={session.context}
          onClose={close}
          onAskAgain={(question, context) => {
            nonce.current += 1;
            pathWhenOpened.current = pathname;
            setSession({
              question: question.trim(),
              context,
              nonce: nonce.current,
            });
          }}
        />
      ) : null}
    </AskInlineContext.Provider>
  );
}

type AskInlineDockProps = {
  initialQuestion: string;
  context?: AskContext;
  onClose: () => void;
  onAskAgain: (question: string, context?: AskContext) => void;
};

/**
 * Panneau Demander au-dessus de la page courante.
 * Mobile : feuille basse. Desktop : carte centrée.
 */
function AskInlineDock({
  initialQuestion,
  context,
  onClose,
  onAskAgain,
}: AskInlineDockProps) {
  const { user } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const titleId = useId();
  const [draft, setDraft] = useState(initialQuestion);
  const inputHostRef = useRef<HTMLDivElement>(null);
  const { state, result, error, limit, reload } = useAskSession(
    initialQuestion,
    context,
    Boolean(user),
  );
  const isDemo = user?.role === 'demo';

  useEffect(() => {
    const t = window.setTimeout(() => {
      inputHostRef.current?.querySelector('input')?.focus();
    }, 40);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  function submit(next: string) {
    const trimmed = next.trim();
    if (trimmed.length < 2) return;
    onAskAgain(trimmed, context);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit(draft);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-8">
      <button
        type="button"
        aria-label="Fermer Demander"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default border-0 bg-black/35 ordo-ask-scrim-in md:bg-black/30"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-[1] flex w-full max-h-[min(90dvh,42rem)] flex-col rounded-t-2xl border border-b-0 border-[var(--border-default)] bg-[var(--background-elevated)] pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_40px_rgba(0,0,0,0.12)] ordo-ask-sheet-in md:max-h-[min(80dvh,36rem)] md:max-w-xl md:rounded-2xl md:border md:pb-0 md:shadow-xl"
      >
        <div
          className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden"
          aria-hidden
        >
          <span className="h-1 w-10 rounded-full bg-[var(--border-strong)] opacity-35" />
        </div>

        <header className="flex shrink-0 items-center gap-2 border-b border-[var(--border-default)] px-4 py-3">
          <OrdoMark size={20} className="text-[var(--action-primary)]" />
          <h2
            id={titleId}
            className="min-w-0 flex-1 text-sm font-semibold text-[var(--text-primary)]"
          >
            Demander à Ordo
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--icon-default)] hover:bg-[var(--background-subtle)] md:h-9 md:w-9"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          </button>
        </header>

        <div className="shrink-0 space-y-2 px-4 pt-3">
          {context?.documentId ? (
            <p className="text-xs text-[var(--text-tertiary)]">
              Contexte : document ouvert — vous pouvez dire « ce document ».
            </p>
          ) : context?.folderId ? (
            <p className="text-xs text-[var(--text-tertiary)]">
              Contexte : dossier ouvert.
            </p>
          ) : context?.demarcheId ? (
            <p className="text-xs text-[var(--text-tertiary)]">
              Contexte : démarche ouverte.
            </p>
          ) : null}
          {isDemo ? <DemoLimitHint /> : null}
          <form
            onSubmit={onSubmit}
            role="search"
            className="flex h-12 items-center gap-1 rounded-full border border-[var(--action-primary)] bg-[var(--background-default)] pr-1.5 pl-1.5"
          >
            <button
              type="submit"
              aria-label="Demander"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--action-primary)]"
            >
              <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden />
            </button>
            <div
              ref={inputHostRef}
              className="flex h-9 min-w-0 flex-1 items-center"
            >
              <AskHistoryField
                value={draft}
                onChange={setDraft}
                onPick={(picked) => submit(picked)}
                placeholder="Demander à Ordo…"
                label="Demander à Ordo"
                listPlacement="above"
                inputClassName="h-9 w-full min-w-0 bg-transparent text-sm leading-9 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
              />
            </div>
          </form>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          <AskSessionBody
            question={initialQuestion}
            state={state}
            result={result}
            error={error}
            limit={limit}
            onRetry={() => void reload()}
            onCancelAction={onClose}
            onLeave={onClose}
            onActionDone={(href, message) => {
              toast({ message });
              onClose();
              router.push(href);
            }}
            onPickSuggestion={(next) => submit(next)}
          />
        </div>
      </section>
    </div>
  );
}

/**
 * Soumet depuis la top bar / le dock mobile :
 * hors `/demander` → panneau inline ; sur `/demander` → navigation URL.
 */
export function useAskSubmit(): (question: string) => void {
  const pathname = usePathname();
  const router = useRouter();
  const askInline = useContext(AskInlineContext);
  const context = askContextFromPathname(pathname);

  return useCallback(
    (question: string) => {
      const href = askHref(question, context);
      if (!href) return;

      if (pathname === '/demander' || !askInline) {
        tapHaptic();
        router.push(href);
        return;
      }

      askInline.open({ question: question.trim(), context });
    },
    [askInline, context, pathname, router],
  );
}
