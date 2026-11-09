'use client';

import { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import {
  demoLimitBody,
  demoLimitTitle,
  formatRetryLabel,
  type DemoLimitInfo,
} from '@/lib/demo-limit';

type DemoLimitNoticeProps = {
  limit: DemoLimitInfo;
  onRetry?: () => void;
};

/**
 * Message rassurant quand la démo borne Ask / Comparer (feuille mobile incluse).
 * `key` force un remount si le délai change (évite setState sync dans un effect).
 */
export function DemoLimitNotice({ limit, onRetry }: DemoLimitNoticeProps) {
  return (
    <DemoLimitCountdown
      key={`${limit.code}:${limit.retryAfterSeconds}`}
      limit={limit}
      onRetry={onRetry}
    />
  );
}

function DemoLimitCountdown({ limit, onRetry }: DemoLimitNoticeProps) {
  const [endsAt] = useState(() => Date.now() + limit.retryAfterSeconds * 1000);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (limit.retryAfterSeconds <= 0) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [limit.retryAfterSeconds]);

  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const canRetry = remaining <= 0;

  return (
    <div
      role="status"
      className="rounded-2xl border border-[var(--status-warning-accent)]/35 bg-[var(--status-warning-subtle)] px-4 py-3.5 text-sm"
    >
      <div className="flex gap-2.5">
        <Info
          aria-hidden
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]"
          strokeWidth={1.75}
        />
        <div className="min-w-0 space-y-1.5">
          <p className="font-medium text-[var(--text-primary)]">
            {demoLimitTitle(limit.code)}
          </p>
          <p className="text-[var(--text-secondary)] leading-snug">
            {demoLimitBody(limit.code)}
          </p>
          <p className="text-[var(--status-warning)] font-medium">
            {formatRetryLabel(remaining)}
          </p>
          {onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              disabled={!canRetry && limit.code === 'demo_llm_ip'}
              className="mt-1 cursor-pointer font-medium text-[var(--text-brand)] hover:underline disabled:cursor-not-allowed disabled:text-[var(--text-tertiary)] disabled:no-underline"
            >
              {canRetry || limit.code === 'demo_llm_daily'
                ? 'Réessayer'
                : `Réessayer (${remaining} s)`}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Ligne discrète avant une demande (dock mobile / feuille). */
export function DemoLimitHint() {
  return (
    <p className="text-xs leading-snug text-[var(--text-tertiary)]">
      Mode démo : demandes limitées (rythme + quota jour). Une pause n’est pas
      un bug.
    </p>
  );
}
