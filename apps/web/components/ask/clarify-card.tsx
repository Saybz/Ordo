'use client';

import Link from 'next/link';
import type { AskProposeSuggestion } from '@ordo/shared-types';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { askHref } from '@/lib/ask-sources';

/** Message clair quand Ordo ne peut pas encore agir — avec pistes proches. */
export function ClarifyCard({
  message,
  suggestions,
  onPick,
}: {
  message: string;
  suggestions?: AskProposeSuggestion[];
  /** Si fourni : reste sur place (dock) au lieu d’aller sur `/demander`. */
  onPick?: (question: string) => void;
}) {
  return (
    <section
      aria-label="Précision nécessaire"
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-5 py-4"
    >
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
        <OrdoMark size={14} className="text-[var(--text-secondary)]" />À
        préciser
      </p>
      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
        {message}
      </p>
      {suggestions && suggestions.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-2">
          {suggestions.map((suggestion) => {
            const href = askHref(suggestion.question);
            if (!href && !onPick) return null;
            const className =
              'flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--action-primary)]';
            return (
              <li key={suggestion.question}>
                {onPick ? (
                  <button
                    type="button"
                    onClick={() => onPick(suggestion.question)}
                    className={className}
                  >
                    {suggestion.label}
                  </button>
                ) : (
                  <Link href={href!} className={className}>
                    {suggestion.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
