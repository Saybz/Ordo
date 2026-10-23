'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import type { AskContext } from '@ordo/shared-types';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { askHref } from '@/lib/ask-sources';
import { tapHaptic } from '@/lib/haptic';

/**
 * Champ de la page Demander : même chrome que le dock mobile / la top bar
 * (pill brand, loupe à gauche, pas de CTA flèche violet).
 */
export function AskForm({
  initialQuestion,
  context,
}: {
  initialQuestion: string;
  context?: AskContext;
}) {
  const router = useRouter();
  const [question, setQuestion] = useState(initialQuestion);
  const href = askHref(question, context);

  function go(next: string) {
    const target = askHref(next, context);
    if (!target) return;
    tapHaptic();
    router.push(target);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    go(question);
  }

  return (
    <form
      id="demander-ask"
      onSubmit={onSubmit}
      role="search"
      className="flex h-12 items-center gap-1 rounded-full border border-[var(--action-primary)] bg-[var(--background-elevated)] pr-1.5 pl-1.5"
    >
      <button
        type="submit"
        aria-label="Demander"
        disabled={!href}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--action-primary)] transition-opacity disabled:cursor-default disabled:opacity-40"
      >
        <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden />
      </button>
      <AskHistoryField
        value={question}
        onChange={setQuestion}
        onPick={(picked) => {
          setQuestion(picked);
          go(picked);
        }}
        placeholder="Demander à Ordo…"
        label="Demander à Ordo"
        inputClassName="h-9 w-full min-w-0 bg-transparent text-base leading-9 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)] md:text-sm"
      />
    </form>
  );
}
