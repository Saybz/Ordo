import Link from 'next/link';
import { ChevronRight, File as FileIcon } from 'lucide-react';
import type { AskSource } from '@ordo/shared-types';
import { excerptParts, groupSourcesByDocument } from '@/lib/ask-sources';
import { PassageNumber } from './passage-number';

function Excerpt({ excerpt }: { excerpt: string }) {
  return (
    <span className="line-clamp-2 text-[var(--text-secondary)]">
      {excerptParts(excerpt).map((part, index) =>
        part.hit ? (
          <strong
            key={index}
            className="font-semibold text-[var(--text-primary)]"
          >
            {part.text}
          </strong>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </span>
  );
}

/** Une carte par Document trouvé ; chaque passage garde le numéro cité dans la réponse. */
export function AskSources({ sources }: { sources: AskSource[] }) {
  const groups = groupSourcesByDocument(sources);
  return (
    <section>
      <h2 className="mb-3 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
        {groups.length === 1
          ? '1 document trouvé'
          : `${groups.length} documents trouvés`}
      </h2>
      <ul className="space-y-2.5">
        {groups.map((group) => (
          <li key={group.documentId}>
            <Link
              href={`/documents/${group.documentId}`}
              className="group block rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 text-sm transition-colors hover:border-[var(--icon-brand)]/50"
            >
              <span className="flex items-center gap-3">
                <FileIcon
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-[var(--icon-brand)]"
                  strokeWidth={1.75}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-[var(--text-primary)] group-hover:text-[var(--text-brand)]">
                    {group.title}
                  </span>
                  <span className="block truncate text-xs text-[var(--text-tertiary)]">
                    {group.location ?? 'Mes documents'}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="h-4 w-4 shrink-0 text-[var(--icon-default)]"
                  strokeWidth={1.75}
                />
              </span>
              <span className="mt-2 block space-y-1.5 pl-7">
                {group.passages.map((passage) => (
                  <span
                    key={passage.n}
                    id={`passage-${passage.n}`}
                    className="-mx-2 flex scroll-mt-28 gap-2 rounded-lg px-2 py-1 transition-colors target:bg-[var(--ai-subtle)] target:ring-1 target:ring-[var(--ai-border)]"
                  >
                    <PassageNumber n={passage.n} />
                    <span className="min-w-0 flex-1">
                      <span className="mb-0.5 block text-xs text-[var(--text-tertiary)]">
                        Page {passage.page}
                      </span>
                      <Excerpt excerpt={passage.excerpt} />
                    </span>
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
