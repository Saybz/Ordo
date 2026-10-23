import { OrdoMark } from '@/components/brand/ordo-mark';

/** Message clair quand Ordo ne peut pas encore agir. */
export function ClarifyCard({ message }: { message: string }) {
  return (
    <section
      aria-label="Précision nécessaire"
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--background-elevated)] px-5 py-4"
    >
      <p className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
        <OrdoMark size={14} className="text-[var(--text-secondary)]" />À
        préciser
      </p>
      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
        {message}
      </p>
    </section>
  );
}
