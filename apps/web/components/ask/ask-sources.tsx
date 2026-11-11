'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, File as FileIcon } from 'lucide-react';
import type { AskSource } from '@ordo/shared-types';
import { excerptParts, groupSourcesByDocument } from '@/lib/ask-sources';
import { documentPageHref } from '@/lib/document-preview';
import { returnPathFor, withReturnTo } from '@/lib/nav-return';
import { PassageNumber } from './passage-number';

function Excerpt({ excerpt }: { excerpt: string }) {
  return (
    <span className="line-clamp-2 text-[var(--text-secondary)] group-hover/excerpt:text-[var(--text-brand)]">
      {excerptParts(excerpt).map((part, index) =>
        part.hit ? (
          <strong
            key={index}
            className="font-semibold text-[var(--text-primary)] group-hover/excerpt:text-[var(--text-brand)]"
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

type AskSourcesProps = {
  sources: AskSource[];
  /** Dock inline : fermer avant d’ouvrir la fiche (sinon le panneau reste). */
  onLeave?: () => void;
};

/** Une carte par Document trouvé ; chaque passage garde le numéro cité dans la réponse. */
export function AskSources({ sources, onLeave }: AskSourcesProps) {
  const pathname = usePathname();
  const returnTo = returnPathFor(pathname);
  const groups = groupSourcesByDocument(sources);
  return (
    <section>
      <h2 className="mb-3 text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
        {groups.length === 1
          ? '1 document trouvé'
          : `${groups.length} documents trouvés`}
      </h2>
      <ul className="space-y-2.5">
        {groups.map((group) => {
          const firstPage = group.passages[0]?.page ?? 1;
          return (
            <li
              key={group.documentId}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3 text-sm"
            >
              <Link
                href={withReturnTo(
                  documentPageHref(group.documentId, firstPage),
                  returnTo,
                )}
                onClick={onLeave}
                className="group flex items-center gap-3"
              >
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
              </Link>
              <ul className="mt-2 space-y-1.5 pl-7">
                {group.passages.map((passage) => {
                  const href = withReturnTo(
                    documentPageHref(group.documentId, passage.page),
                    returnTo,
                  );
                  return (
                    <li
                      key={passage.n}
                      id={`passage-${passage.n}`}
                      className="-mx-2 flex scroll-mt-28 gap-2 rounded-lg px-2 py-1 transition-colors target:bg-[var(--ai-subtle)] target:ring-1 target:ring-[var(--ai-border)]"
                    >
                      <PassageNumber n={passage.n} />
                      <span className="min-w-0 flex-1">
                        <Link
                          href={href}
                          onClick={onLeave}
                          className="mb-0.5 block text-xs text-[var(--text-tertiary)] hover:text-[var(--text-brand)]"
                        >
                          Page {passage.page}
                        </Link>
                        <Link
                          href={href}
                          onClick={onLeave}
                          className="group/excerpt block"
                        >
                          <Excerpt excerpt={passage.excerpt} />
                        </Link>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
