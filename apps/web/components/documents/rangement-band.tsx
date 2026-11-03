import type { DocumentRangement } from '@ordo/shared-types';
import { creationHint } from '@/lib/rangement-copy';

const btnPrimary =
  'inline-flex h-10 cursor-pointer items-center rounded-xl bg-[var(--action-primary)] px-3 text-sm font-medium text-[var(--text-on-brand)] hover:bg-[var(--action-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60';

const btnSecondary =
  'inline-flex h-10 cursor-pointer items-center rounded-xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-subtle)] disabled:cursor-not-allowed disabled:opacity-60';

/** Proposition ouverte : accepter, choisir un autre Folder, ou écarter. */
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
  return (
    <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-4 py-3">
      <p className="text-sm font-medium text-[var(--text-primary)]">
        Ranger dans {path} ?
      </p>
      {hint ? (
        <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={btnPrimary}
          disabled={pending}
          onClick={onAccept}
        >
          {pending ? 'Rangement…' : 'Ranger'}
        </button>
        <button
          type="button"
          className={btnSecondary}
          disabled={pending}
          onClick={onChoose}
        >
          Choisir un autre dossier…
        </button>
        <button
          type="button"
          className={btnSecondary}
          disabled={pending}
          onClick={onDismiss}
        >
          Laisser dans Mes documents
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
