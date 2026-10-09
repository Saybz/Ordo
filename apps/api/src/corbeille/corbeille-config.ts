export type CorbeilleConfig = {
  purgeSecret: string;
  retentionDays: number;
};

export function loadCorbeilleConfig(
  env: NodeJS.ProcessEnv = process.env,
): CorbeilleConfig {
  const purgeSecret = env.PURGE_SECRET?.trim();
  if (!purgeSecret) {
    throw new Error('PURGE_SECRET is required');
  }

  const retentionRaw = env.CORBEILLE_RETENTION_DAYS;
  const retentionDays = retentionRaw ? Number(retentionRaw) : 30;
  if (!Number.isFinite(retentionDays) || retentionDays <= 0) {
    throw new Error('CORBEILLE_RETENTION_DAYS must be a positive number');
  }

  return { purgeSecret, retentionDays };
}
