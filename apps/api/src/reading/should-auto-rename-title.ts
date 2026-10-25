const FILE_EXT = /\.(pdf|png|jpe?g|webp)$/i;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Longue chaîne surtout alphanumérique (hash MinIO / id scan). */
const MACHINE_TOKEN = /^[A-Za-z0-9._-]{24,}$/;

/**
 * Vrai si le titre actuel ressemble encore au fichier d’import
 * (pas un intitulé humain déjà choisi).
 */
export function shouldAutoRenameTitle(
  title: string,
  originalFilename: string,
): boolean {
  const t = title.trim();
  const file = basename(originalFilename.trim());
  if (!t) return true;
  if (file && t === file) return true;

  const withoutExt = t.replace(FILE_EXT, '');
  if (UUID.test(withoutExt)) return true;
  if (MACHINE_TOKEN.test(withoutExt) && !/\s/.test(t)) return true;
  if (FILE_EXT.test(t) && !/\s/.test(withoutExt.replace(/[_-]/g, ''))) {
    return true;
  }
  return false;
}

function basename(path: string): string {
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] ?? path;
}
