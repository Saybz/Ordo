import type { DocumentRangement } from '@ordo/shared-types';
import { creationHint } from '@/lib/rangement-copy';

const btnPrimary =
  'inline-flex h-9 shrink-0 cursor-pointer items-center rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const linkAction =
  'cursor-pointer text-sm font-medium text-[var(--text-secondary)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline';

/** Proposition ouverte : bandeau compact (Ranger + liens secondaires). */
export function RangementBand({
  rangement,
  pending,
  error,
  onAccept,
  onChoose,
  onDismiss,
}: {
  rangement: DocumentRangement;
  pending: boolean;
  error: string | null;
  onAccept: () => void;
  onChoose: () => void;
  onDismiss: () => void;
}) {
  const path = rangement.path.join(' / ');
  const hint = creationHint(rangement);
  const reason = rangement.reason?.trim() || null;
  return (
    <section className="w-fit max-w-full rounded-2xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Ranger dans {path}&nbsp;?
          </p>
          {reason ? (
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {reason}
            </p>
          ) : null}
          {hint ? (
            <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">{hint}</p>
          ) : null}
        </div>
        <button
          type="button"
          className={btnPrimary}
          disabled={pending}
          onClick={onAccept}
        >
          {pending ? 'Rangement…' : 'Ranger'}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          className={linkAction}
          disabled={pending}
          onClick={onChoose}
        >
          Autre dossier…
        </button>
        <button
          type="button"
          className={linkAction}
          disabled={pending}
          onClick={onDismiss}
        >
          Laisser ici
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
