'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { OrdoMark } from '@/components/brand/ordo-mark';

export type LibraryOrdoAction = {
  id: string;
  /** Libellé court (mobile) — ex. « Décrire · 3 ». */
  label: string;
  /** Libellé plus long dès `md` si besoin. */
  labelMd?: string;
  pending?: boolean;
  pendingLabel?: string;
  /** Navigation (ex. file « À ranger ») — exclusif de `onClick`. */
  href?: string;
  onClick?: () => void;
};

type LibraryOrdoActionsProps = {
  actions: LibraryOrdoAction[];
};

function actionLabel(
  action: LibraryOrdoAction,
  variant: 'short' | 'long',
): string {
  if (action.pending) {
    return action.pendingLabel ?? action.label;
  }
  if (variant === 'long') {
    return action.labelMd ?? action.label;
  }
  return action.label;
}

function Label({ action }: { action: LibraryOrdoAction }) {
  return (
    <>
      <span className="md:hidden">{actionLabel(action, 'short')}</span>
      <span className="hidden md:inline">{actionLabel(action, 'long')}</span>
    </>
  );
}

const softSurface =
  'rounded-2xl bg-[var(--ai-subtle)] text-sm font-medium text-[var(--text-primary)]';

/** Une seule surface AI cliquable (une action). */
function QueueBanner({ action }: { action: LibraryOrdoAction }) {
  const body = (
    <>
      <OrdoMark
        size={14}
        className={
          action.pending
            ? 'animate-pulse text-[var(--ai-default)]'
            : 'text-[var(--ai-default)]'
        }
        aria-hidden
      />
      <span className="min-w-0 truncate">
        <Label action={action} />
      </span>
      {action.href ? (
        <ChevronRight
          className="ml-0.5 h-4 w-4 shrink-0 text-[var(--ai-default)]/70"
          strokeWidth={1.75}
          aria-hidden
        />
      ) : null}
    </>
  );

  const className = `mb-3 inline-flex min-h-10 max-w-full items-center gap-2 px-3 py-2 transition-colors hover:bg-[var(--ai-subtle)]/80 sm:mb-4 ${softSurface}`;

  if (action.href) {
    return (
      <Link
        href={action.href}
        aria-label="Actions Ordo"
        className={`${className} cursor-pointer`}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={action.pending}
      onClick={action.onClick}
      aria-label="Actions Ordo"
      className={`${className} cursor-pointer disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {body}
    </button>
  );
}

/**
 * Segment homogène : libellé centré + slot trailing fixe (chevron ou vide)
 * pour que Décrire et À ranger aient le même poids.
 */
function Segment({ action }: { action: LibraryOrdoAction }) {
  const className =
    'inline-flex min-h-10 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 px-2.5 py-2 transition-colors hover:bg-[var(--background-elevated)]/55 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-3';

  const body = (
    <>
      <span className="min-w-0 truncate text-center">
        <Label action={action} />
      </span>
      <ChevronRight
        className="h-3.5 w-3.5 shrink-0 text-[var(--ai-default)]/70"
        strokeWidth={1.75}
        aria-hidden
      />
    </>
  );

  if (action.href) {
    return (
      <Link href={action.href} className={className}>
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={action.pending}
      onClick={action.onClick}
      className={className}
    >
      {body}
    </button>
  );
}

/**
 * Barre soft : rail Ordo (marque) | segments égaux séparés par un filet.
 */
function SegmentedBar({ actions }: { actions: LibraryOrdoAction[] }) {
  const anyPending = actions.some((a) => a.pending);
  const onlyQueue = actions.every((a) => a.id === 'a-ranger');

  return (
    <section
      aria-label="Actions Ordo"
      className={`mb-3 flex w-full max-w-full items-stretch overflow-hidden sm:mb-4 sm:w-auto ${softSurface}`}
    >
      <div className="flex shrink-0 items-center gap-2 border-r border-[var(--ai-border)]/35 px-2.5 sm:px-3">
        <OrdoMark
          size={14}
          className={
            anyPending
              ? 'animate-pulse text-[var(--ai-default)]'
              : 'text-[var(--ai-default)]'
          }
          aria-hidden
        />
        <p className="hidden text-xs leading-snug font-normal text-[var(--text-secondary)] sm:block">
          {onlyQueue
            ? 'Des dossiers proposés attendent votre accord.'
            : 'Ordo peut encore décrire ou ranger.'}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 divide-x divide-[var(--ai-border)]/35">
        {actions.map((action) => (
          <Segment key={action.id} action={action} />
        ))}
      </div>
    </section>
  );
}

/**
 * Bandeau Ordo : rattrapages (Décrire, Proposer) et continuité « À ranger ».
 * 1 action → pastille. 2+ → barre segmentée (marque à part, segments symétriques).
 */
export function LibraryOrdoActions({ actions }: LibraryOrdoActionsProps) {
  if (actions.length === 0) return null;
  if (actions.length === 1) return <QueueBanner action={actions[0]!} />;
  return <SegmentedBar actions={actions} />;
}
