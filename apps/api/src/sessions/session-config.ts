export type SessionConfig = {
  redisUrl: string;
  cookieName: string;
  /** TTL session compte perso (défaut 7 j). */
  ttlSeconds: number;
  /** TTL session démo publique (défaut 2 h). */
  demoTtlSeconds: number;
  secureCookie: boolean;
};

export function loadSessionConfig(
  env: NodeJS.ProcessEnv = process.env,
): SessionConfig {
  const ttlSeconds = positiveSeconds(
    env.SESSION_TTL_SECONDS,
    60 * 60 * 24 * 7,
    'SESSION_TTL_SECONDS',
  );
  const demoTtlSeconds = positiveSeconds(
    env.DEMO_SESSION_TTL_SECONDS,
    60 * 60 * 2,
    'DEMO_SESSION_TTL_SECONDS',
  );

  return {
    redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
    cookieName: env.SESSION_COOKIE_NAME ?? 'ordo_session',
    ttlSeconds,
    demoTtlSeconds,
    secureCookie: env.SESSION_COOKIE_SECURE === 'true',
  };
}

function positiveSeconds(
  raw: string | undefined,
  fallback: number,
  name: string,
): number {
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`${name} must be a positive number`);
  }
  return n;
}
