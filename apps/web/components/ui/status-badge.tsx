'use client';

import type { ReadingStatus } from '@ordo/shared-types';
import { readingStatusLabel, readingStatusTone } from '@/lib/reading-status';

/** Pastille En analyse / Illisible — fondu au changement de statut (pas de bounce). */
export function StatusBadge({ status }: { status: ReadingStatus }) {
  const label = readingStatusLabel(status);
  const tone = readingStatusTone(status);
  if (!label || !tone) return null;

  const className =
    tone === 'ai'
      ? 'bg-[var(--ai-subtle)] text-[var(--ai-default)]'
      : 'bg-[var(--status-error-subtle)] text-[var(--status-error)]';

  return (
    <span
      key={status}
      className={`ordo-badge-swap inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}

/** Libellé ou pastille selon le statut — même entrée au passage vers Prêt. */
export function ReadingStatusLabel({ status }: { status: ReadingStatus }) {
  if (status === 'pret') {
    return (
      <span key="pret" className="ordo-badge-swap shrink-0">
        Prêt
      </span>
    );
  }
  return <StatusBadge status={status} />;
}
