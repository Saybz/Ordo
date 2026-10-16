'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { AskHistoryField } from '@/components/ask/ask-history-field';
import { askHref } from '@/lib/ask-sources';

/** Champ de la page Demander : reformuler sans remonter, y compris en mobile. */
export function AskForm({ initialQuestion }: { initialQuestion: string }) {
  const router = useRouter();
  const [question, setQuestion] = useState(initialQuestion);
  const href = askHref(question);

  function go(next: string) {
    const target = askHref(next);
    if (target) router.push(target);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    go(question);
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="relative flex items-center gap-3 rounded-2xl border border-[var(--ai-border)] bg-[var(--background-elevated)] py-2 pr-2 pl-4 focus-within:ring-2 focus-within:ring-[var(--ai-border)]/30"
    >
      <Sparkles
        aria-hidden
        className="h-4 w-4 shrink-0 text-[var(--ai-default)]"
        strokeWidth={1.75}
      />
      <AskHistoryField
        value={question}
        onChange={setQuestion}
        onPick={(picked) => {
          setQuestion(picked);
          go(picked);
        }}
        placeholder="Posez une question sur vos documents…"
        label="Question pour Ordo"
        inputClassName="w-full bg-transparent py-1.5 text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
      />
      <button
        type="submit"
        aria-label="Demander"
        disabled={!href}
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[var(--ai-default)] text-[var(--text-on-brand)] transition-opacity disabled:cursor-default disabled:opacity-40"
      >
        <ArrowRight aria-hidden className="h-4 w-4" strokeWidth={2} />
      </button>
    </form>
  );
}
