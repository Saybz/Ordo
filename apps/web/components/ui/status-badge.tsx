import type { ReadingStatus } from '@ordo/shared-types';
import { readingStatusLabel, readingStatusTone } from '@/lib/reading-status';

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
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
