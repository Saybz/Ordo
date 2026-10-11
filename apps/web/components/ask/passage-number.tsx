const pill =
  'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-medium text-[var(--ai-default)] tabular-nums';

/** Numéro d'un passage, le même dans la réponse et sur la carte. */
export function PassageNumber({ n }: { n: number }) {
  return (
    <span
      className={`${pill} bg-[var(--ai-subtle)] in-target:bg-[var(--background-elevated)]`}
    >
      {n}
    </span>
  );
}

/** Citation `[n]` de la réponse : descend jusqu'au passage et le met en avant. */
export function PassageLink({ n }: { n: number }) {
  return (
    <a
      href={`#passage-${n}`}
      aria-label={`Voir le passage ${n}`}
      className={`${pill} mx-0.5 bg-[var(--background-elevated)] align-[0.1em] no-underline ring-1 ring-[var(--ai-border)]/50 transition-colors hover:bg-[var(--ai-default)] hover:text-[var(--text-on-brand)]`}
    >
      {n}
    </a>
  );
}
