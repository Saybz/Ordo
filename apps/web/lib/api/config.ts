/**
 * Préfixe same-origin : le navigateur parle à Next, qui reverse-proxy vers Nest.
 * Évite le piège SameSite (localhost vs IP LAN = sites différents → cookie non envoyé).
 */
export const API_BROWSER_PREFIX = '/ordo-api';

/** Base URL de l’API Nest (jamais MinIO). */
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return API_BROWSER_PREFIX;
  }
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
}
