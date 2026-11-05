'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import type { DocumentNotice } from '@ordo/shared-types';
import { OrdoMark } from '@/components/brand/ordo-mark';
import { documentPageHref } from '@/lib/document-preview';

/** Notice à droite du papier dès xl ; sous xl, repliable pour laisser voir les pages. */
export function DocumentNoticeBand({
  documentId,
  notice,
  ignoringFactId,
  onIgnore,
  ignoreError,
  onRedescribe,
  redescribePending,
  redescribeError,
  /** Sous xl : fermé par défaut, résumé tronqué + chevron. */
  collapsible = false,
}: {
  documentId: string;
  notice: DocumentNotice;
  ignoringFactId?: string | null;
  onIgnore?: (factId: string) => void;
  ignoreError?: string | null;
  onRedescribe?: () => void;
  redescribePending?: boolean;
  redescribeError?: string | null;
  collapsible?: boolean;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(!collapsible);
  const expanded = !collapsible || open;

  return (
    <section
      aria-label="En bref"
      aria-busy={redescribePending || undefined}
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-3"
    >
      {collapsible ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
          className="flex w-full cursor-pointer items-start gap-3 text-left"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
                En bref
              </p>
              <p className="rounded-full bg-[var(--background-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                {notice.type}
              </p>
            </div>
            {!expanded && notice.summary ? (
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-[var(--text-primary)]">
                {notice.summary}
              </p>
            ) : null}
            {!expanded && !notice.summary ? (
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Voir le résumé et les faits
              </p>
            ) : null}
          </div>
          <ChevronDown
            aria-hidden
            className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--icon-default)] transition-transform duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none ${
              expanded ? 'rotate-180' : ''
            }`}
            strokeWidth={1.75}
          />
        </button>
      ) : (
        <header className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
            En bref
          </p>
          <p className="rounded-full bg-[var(--background-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
            {notice.type}
          </p>
        </header>
      )}

      <div
        id={panelId}
        hidden={collapsible && !expanded ? true : undefined}
        className={collapsible && !expanded ? 'hidden' : undefined}
      >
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
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[var(--text-brand)] hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline"
            >
              <OrdoMark
                size={14}
                className={
                  redescribePending
                    ? 'animate-pulse text-[var(--action-primary)]'
                    : 'text-[var(--text-brand)]'
                }
              />
              {redescribePending
                ? 'Description en cours…'
                : 'Décrire à nouveau'}
            </button>
            {redescribeError ? (
              <p
                className="mt-2 text-xs text-[var(--status-error)]"
                role="alert"
              >
                {redescribeError}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
