import Link from 'next/link';
import type { DocumentNotice } from '@ordo/shared-types';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { documentPageHref } from '@/lib/document-preview';

/** Notice à droite du papier dès xl, au-dessus des pages en dessous. */
export function DocumentNoticeBand({
  documentId,
  notice,
  ignoringFactId,
  onIgnore,
  ignoreError,
  onRedescribe,
  redescribePending,
  redescribeError,
}: {
  documentId: string;
  notice: DocumentNotice;
  ignoringFactId?: string | null;
  onIgnore?: (factId: string) => void;
  ignoreError?: string | null;
  onRedescribe?: () => void;
  redescribePending?: boolean;
  redescribeError?: string | null;
}) {
  return (
    <section
      aria-label="En bref"
      aria-busy={redescribePending || undefined}
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-4"
    >
      <header className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
          En bref
        </p>
        <p className="rounded-full bg-[var(--background-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
          {notice.type}
        </p>
      </header>
      {notice.summary ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">
          {notice.summary}
        </p>
      ) : null}
      {notice.facts.length > 0 ? (
        <ul className="mt-4 flex flex-col gap-3 border-t border-[var(--border-default)] pt-3">
          {notice.facts.map((fact) => {
            const factId = fact.id;
            return (
              <li
                key={factId ?? `${fact.page}-${fact.label}-${fact.value}`}
                className="flex flex-col gap-0.5"
              >
                <span className="text-xs text-[var(--text-tertiary)]">
                  {fact.label}
                </span>
                <Link
                  href={documentPageHref(documentId, fact.page)}
                  className="text-sm font-medium break-words text-[var(--text-primary)] hover:text-[var(--text-brand)]"
                >
                  {fact.value}
                </Link>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <Link
                    href={documentPageHref(documentId, fact.page)}
                    className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-brand)]"
                  >
                    Page {fact.page}
                  </Link>
                  {factId && onIgnore ? (
                    <button
                      type="button"
                      onClick={() => onIgnore(factId)}
                      disabled={ignoringFactId === factId}
                      className="cursor-pointer text-xs text-[var(--text-tertiary)] hover:text-[var(--status-error)] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {ignoringFactId === factId ? 'Ignore…' : 'Ignorer'}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
      {ignoreError ? (
        <p className="mt-2 text-xs text-[var(--status-error)]" role="alert">
          {ignoreError}
        </p>
      ) : null}
      {onRedescribe ? (
        <div className="mt-4 border-t border-[var(--border-default)] pt-3">
          <p className="text-xs leading-relaxed text-[var(--text-tertiary)]">
            Les faits ignorés peuvent revenir.
          </p>
          <button
            type="button"
            onClick={onRedescribe}
            disabled={redescribePending}
            className="mt-2 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <OrdoMark
              size={16}
              className={
                redescribePending
                  ? 'animate-pulse text-[var(--action-primary)]'
                  : undefined
              }
            />
            {redescribePending ? 'Description en cours…' : 'Décrire à nouveau'}
          </button>
          {redescribeError ? (
            <p className="mt-2 text-xs text-[var(--status-error)]" role="alert">
              {redescribeError}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
