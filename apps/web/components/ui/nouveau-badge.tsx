/** Pastille « Nouveau » : la fiche n'a pas encore été ouverte. Pas un statut de lecture. */
export function NouveauBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-[var(--background-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
      Nouveau
    </span>
  );
}
