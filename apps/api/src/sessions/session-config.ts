export type SessionConfig = {
  redisUrl: string;
  cookieName: string;
  ttlSeconds: number;
  secureCookie: boolean;
};

export function loadSessionConfig(
  env: NodeJS.ProcessEnv = process.env,
): SessionConfig {
  const ttlRaw = env.SESSION_TTL_SECONDS;
  const ttlSeconds = ttlRaw ? Number(ttlRaw) : 60 * 60 * 24 * 7;
  if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error('SESSION_TTL_SECONDS must be a positive number');
  }

  return {
    redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
    cookieName: env.SESSION_COOKIE_NAME ?? 'ordo_session',
    ttlSeconds,
    secureCookie: env.SESSION_COOKIE_SECURE === 'true',
  };
}
