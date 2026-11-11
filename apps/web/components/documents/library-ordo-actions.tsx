'use client';

import Link from 'next/link';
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

const chipPrimary =
  'inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--ai-border)]/40 bg-[var(--background-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

const chipSecondary =
  'inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--ai-border)]/40 bg-transparent px-3 py-2 text-sm font-medium text-[var(--ai-default)] hover:bg-[var(--background-elevated)] disabled:cursor-not-allowed disabled:opacity-60';

function ActionChip({
  action,
  primary,
}: {
  action: LibraryOrdoAction;
  primary: boolean;
}) {
  const className = `${primary ? chipPrimary : chipSecondary} ${action.href ? '' : 'cursor-pointer'}`;
  const mark = (
    <OrdoMark
      size={14}
      className={
        action.pending
          ? 'animate-pulse text-[var(--ai-default)]'
          : 'text-[var(--ai-default)]'
      }
      aria-hidden
    />
  );
  const label = (
    <>
      <span className="md:hidden">{actionLabel(action, 'short')}</span>
      <span className="hidden md:inline">{actionLabel(action, 'long')}</span>
    </>
  );

  if (action.href) {
    return (
      <Link href={action.href} className={`${className} cursor-pointer`}>
        {mark}
        {label}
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
      {mark}
      {label}
    </button>
  );
}

/**
 * Bandeau Ordo : rattrapages (Décrire, Proposer) et continuité « À ranger ».
 */
export function LibraryOrdoActions({ actions }: LibraryOrdoActionsProps) {
  if (actions.length === 0) return null;

  const [primary, ...secondary] = actions;
  const onlyAcceptQueue =
    actions.length === 1 && actions[0]?.id === 'a-ranger';

  return (
    <section
      aria-label="Actions Ordo"
      className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-[var(--ai-border)]/35 bg-[var(--ai-subtle)] p-1.5 sm:mb-4 sm:gap-3 sm:px-3 sm:py-2"
    >
      <p className="hidden shrink-0 text-xs leading-snug text-[var(--text-secondary)] sm:block">
        {onlyAcceptQueue
          ? 'Des dossiers proposés attendent votre accord.'
          : 'Ordo peut encore décrire ou ranger.'}
      </p>
      <ActionChip action={primary} primary />
      {secondary.map((action) => (
        <ActionChip key={action.id} action={action} primary={false} />
      ))}
    </section>
  );
}
