/**
 * `WEB_ORIGIN` : une URL, ou plusieurs séparées par des virgules
 * (ex. localhost + IP LAN pour tester Mac et téléphone).
 */
export function parseWebOrigins(
  raw: string | undefined,
  fallback = 'http://localhost:3000',
): string[] {
  const parts = (raw?.trim() || fallback)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [fallback];
}

/** Première origine : redirects OAuth / liens « retour web ». */
export function primaryWebOrigin(
  raw: string | undefined,
  fallback = 'http://localhost:3000',
): string {
  return parseWebOrigins(raw, fallback)[0] ?? fallback;
}
