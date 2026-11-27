import Link from 'next/link';
import type { DocumentPossibleDoublon } from '@ordo/shared-types';

const linkAction =
  'cursor-pointer text-sm font-medium text-[var(--text-secondary)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline';

const btnDanger =
  'inline-flex h-9 shrink-0 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--status-error)] hover:bg-[var(--status-error-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

/** Suspicion post-Notice : toujours un lien vers l’autre Document. */
export function DoublonBand({
  possibleDoublon,
  pending,
  error,
  onDismiss,
  onTrash,
}: {
  possibleDoublon: DocumentPossibleDoublon;
  pending: boolean;
  error: string | null;
  onDismiss: () => void;
  onTrash: () => void;
}) {
  const { other, reason } = possibleDoublon;
  return (
    <section className="w-fit max-w-full rounded-2xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Un document ressemble beaucoup à celui‑ci
        </p>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          <Link
            href={`/documents/${other.id}`}
            className="font-medium text-[var(--text-brand)] underline-offset-2 hover:underline"
          >
            {other.title}
          </Link>
        </p>
        {reason ? (
          <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">{reason}</p>
        ) : null}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link
          href={`/documents/${other.id}`}
          className="inline-flex h-9 shrink-0 items-center rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)]"
        >
          Voir l’autre
        </Link>
        <button
          type="button"
          className={btnDanger}
          disabled={pending}
          onClick={onTrash}
        >
          Mettre celui‑ci à la corbeille
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          className={linkAction}
          disabled={pending}
          onClick={onDismiss}
        >
          Ce n’est pas un doublon
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-xs text-[var(--status-error)]" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
