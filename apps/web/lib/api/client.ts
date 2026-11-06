import { getApiBaseUrl } from './config';
import { ApiError } from './errors';

export { ApiError, isUnauthorized } from './errors';

type ApiFetchOptions = Omit<RequestInit, 'credentials' | 'body'> & {
  body?: unknown;
  /** Multipart : ne pas JSON.stringify ni forcer Content-Type. */
  formData?: FormData;
};

function messageFromBody(status: number, body: unknown): string {
  if (body && typeof body === 'object' && 'message' in body) {
    const raw = (body as { message: unknown }).message;
    if (typeof raw === 'string' && raw.length > 0) return raw;
    if (Array.isArray(raw) && raw.every((x) => typeof x === 'string')) {
      return raw.join(', ');
    }
  }
  if (status === 401) return 'Session expirée. Reconnectez-vous.';
  if (status === 403) return 'Accès refusé.';
  if (status === 404) return 'Ressource introuvable.';
  return `Erreur serveur (${status}).`;
}

function codeFromBody(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || !('code' in body)) return undefined;
  const code = (body as { code: unknown }).code;
  return typeof code === 'string' && code.length > 0 ? code : undefined;
}

function retryAfterFrom(
  body: unknown,
  header: string | null,
): number | undefined {
  if (body && typeof body === 'object' && 'retryAfterSeconds' in body) {
    const n = Number(
      (body as { retryAfterSeconds: unknown }).retryAfterSeconds,
    );
    if (Number.isFinite(n) && n > 0) return Math.floor(n);
  }
  if (header) {
    const n = Number(header);
    if (Number.isFinite(n) && n > 0) return Math.floor(n);
  }
  return undefined;
}

/**
 * Appel HTTP vers l’API avec cookie de session (`credentials: 'include'`).
 * Le web ne parle qu’à l’API — pas à MinIO / Postgres.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { body, formData, headers: initHeaders, ...rest } = options;
  const headers = new Headers(initHeaders);

  let payload: BodyInit | undefined;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  const url = `${getApiBaseUrl().replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
  const res = await fetch(url, {
    ...rest,
    headers,
    body: payload,
    credentials: 'include',
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let parsed: unknown = undefined;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = text;
    }
  }

  if (!res.ok) {
    throw new ApiError(res.status, messageFromBody(res.status, parsed), {
      code: codeFromBody(parsed),
      retryAfterSeconds: retryAfterFrom(parsed, res.headers.get('Retry-After')),
    });
  }

  return parsed as T;
}
