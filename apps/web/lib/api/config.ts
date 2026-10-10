/** Base URL de l’API Nest (jamais MinIO). Défaut local = port 3001. */
export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
}
