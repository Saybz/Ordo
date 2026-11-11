'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Info, TriangleAlert, X } from 'lucide-react';
import type { AlerteSummary } from '@ordo/shared-types';
import { documentPageHref } from '@/lib/document-preview';
import { returnPathFor, withReturnTo } from '@/lib/nav-return';

const EXIT_MS = 180;

type FindingCardProps = {
  alerte: AlerteSummary;
  documentTitle?: string;
  onDismiss: (id: string) => void | Promise<void>;
  /** Accueil : carte mise en avant + CTA « Ouvrir la page ». */
  featured?: boolean;
};

export function FindingCard({
  alerte,
  documentTitle,
  onDismiss,
  featured = false,
}: FindingCardProps) {
  const pathname = usePathname();
  const [leaving, setLeaving] = useState(false);
  const urgent = alerte.priority === 'urgente';
  const Icon = urgent ? TriangleAlert : Info;
  const href = withReturnTo(
    documentPageHref(alerte.documentId, alerte.page),
    returnPathFor(pathname),
  );

  async function handleDismiss() {
    if (leaving) return;
    setLeaving(true);
    await new Promise((r) => window.setTimeout(r, EXIT_MS));
    try {
      await Promise.resolve(onDismiss(alerte.id));
    } catch {
      setLeaving(false);
    }
  }

  return (
    <article
      className={`relative min-w-0 overflow-hidden rounded-2xl ${
        urgent
          ? 'border border-[var(--status-error)]/15 bg-[var(--status-error-subtle)]/55'
          : 'border border-[var(--border-default)] bg-[var(--background-elevated)]'
      } ${
        featured
          ? 'p-5 shadow-[0_8px_24px_-12px_rgba(60,50,40,0.18)]'
          : 'px-4 py-3.5'
      } ${leaving ? 'ordo-list-item-out' : ''}`}
    >
      {urgent ? (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-1 bg-[var(--status-error)]/70"
        />
      ) : null}

      <div className={`flex items-start gap-3 ${urgent ? 'pl-2' : ''}`}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${
                urgent
                  ? 'bg-[var(--background-elevated)]/80 text-[var(--status-error)]'
                  : 'bg-[var(--background-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={1.75} />
              {urgent ? 'Urgente' : 'À noter'}
            </span>
            <button
              type="button"
              disabled={leaving}
              onClick={() => void handleDismiss()}
              aria-label="Ignorer cette alerte"
              title="Ignorer"
              className="relative z-[1] inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:bg-[var(--background-elevated)]/80 hover:text-[var(--text-secondary)] disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            </button>
          </div>

          <p
            className={`mt-2.5 font-medium break-words text-[var(--text-primary)] ${
              featured
                ? 'text-[0.95rem] leading-snug md:text-base'
                : 'text-sm leading-snug'
            }`}
          >
            {alerte.message}
          </p>

          <p className="mt-2 truncate text-xs text-[var(--text-tertiary)]">
            <span className="text-[var(--text-secondary)]">
              {documentTitle ?? 'Document'}
            </span>
            <span aria-hidden> · </span>
            Page {alerte.page}
          </p>

          {featured ? (
            <Link
              href={href}
              className="relative z-[1] mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--action-primary)] px-3.5 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
            >
              Ouvrir la page
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            </Link>
          ) : (
            <Link
              href={href}
              className="relative z-[1] mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-brand)] hover:underline"
            >
              Ouvrir
              <ArrowRight className="h-3 w-3" strokeWidth={2} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
