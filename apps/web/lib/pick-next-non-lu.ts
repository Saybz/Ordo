/** Premier Non lu de la file, hors `excludeId` (fiche courante / déjà ouverte). */
export function pickNextNonLuId(
  ids: readonly string[],
  excludeId: string | null,
): string | null {
  for (const id of ids) {
    if (id !== excludeId) return id;
  }
  return null;
}
