import { OrdoMark } from '@/components/brand/ordo-mark';

/** Colonne « En bref » avant Notice : même chrome, CTA Décrire + texte rassurant. */
export function DocumentDescribePrompt({
  onDescribe,
  pending,
  error,
}: {
  onDescribe: () => void;
  pending?: boolean;
  error?: string | null;
}) {
  return (
    <section
      aria-label="En bref"
      aria-busy={pending || undefined}
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-4"
    >
      <header>
        <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
          En bref
        </p>
      </header>
      <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">
        Ordo peut résumer ce document et en tirer les faits utiles, avec la page
        citée. Rien n’est modifié tant que vous ne lancez pas la description.
      </p>
      <div className="mt-4 border-t border-[var(--border-default)] pt-3">
        <button
          type="button"
          onClick={onDescribe}
          disabled={pending}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--background-subtle)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--background-default)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <OrdoMark
            size={16}
            className={
              pending
                ? 'animate-pulse text-[var(--action-primary)]'
                : 'text-[var(--text-brand)]'
            }
          />
          {pending ? 'Description en cours…' : 'Décrire'}
        </button>
        {error ? (
          <p className="mt-2 text-xs text-[var(--status-error)]" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
