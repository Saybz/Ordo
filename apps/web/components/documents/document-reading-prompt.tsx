import { OrdoLoader } from '@/components/ui/ordo-loader';
import { StatusBadge } from '@/components/ui/status-badge';

/** Colonne « En bref » pendant la lecture : même chrome, état En analyse. */
export function DocumentReadingPrompt() {
  return (
    <section
      aria-label="En bref"
      aria-busy
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-4 py-4"
    >
      <header className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-[var(--text-tertiary)] uppercase">
          En bref
        </p>
        <StatusBadge status="en_analyse" />
      </header>
      <div className="mt-4 flex flex-col items-center gap-3 text-center">
        <OrdoLoader size="sm" label="Ordo lit ce document" />
        <p className="text-sm font-medium text-[var(--text-primary)]">
          Ordo lit ce document
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
        Ordo extrait le texte, puis pourra le résumer et en tirer les faits
        utiles, avec la page citée. Vous pouvez quitter : la lecture continue.
      </p>
    </section>
  );
}
