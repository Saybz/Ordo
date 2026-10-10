const DAY_MS = 24 * 60 * 60 * 1000;

/** Emplacement de retour à la restauration : Folder d'origine s'il existe encore, sinon la racine. */
export function corbeilleOriginLabel(folderName: string | null): string {
  return folderName ?? 'Mes documents';
}

/** Délai avant destruction définitive, arrondi au jour supérieur. */
export function purgeDelayLabel(
  purgeAt: string,
  now: Date = new Date(),
): string {
  const days = Math.ceil(
    (new Date(purgeAt).getTime() - now.getTime()) / DAY_MS,
  );
  if (days <= 0) return 'Suppression définitive imminente';
  if (days === 1) return 'Supprimé définitivement demain';
  return `Supprimé définitivement dans ${days} jours`;
}
