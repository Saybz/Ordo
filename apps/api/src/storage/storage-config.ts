export type StorageConfig = {
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  forcePathStyle: boolean;
  downloadTtlSeconds: number;
};

export function loadStorageConfig(
  env: NodeJS.ProcessEnv = process.env,
): StorageConfig {
  const accessKey = env.MINIO_ROOT_USER ?? env.MINIO_ACCESS_KEY;
  const secretKey = env.MINIO_ROOT_PASSWORD ?? env.MINIO_SECRET_KEY;
  if (!accessKey || !secretKey) {
    throw new Error('MINIO_ROOT_USER and MINIO_ROOT_PASSWORD are required');
  }

  const ttlRaw = env.MINIO_DOWNLOAD_TTL_SECONDS;
  const downloadTtlSeconds = ttlRaw ? Number(ttlRaw) : 60;
  if (!Number.isFinite(downloadTtlSeconds) || downloadTtlSeconds <= 0) {
    throw new Error('MINIO_DOWNLOAD_TTL_SECONDS must be a positive number');
  }

  return {
    endpoint: (env.MINIO_ENDPOINT ?? 'http://127.0.0.1:9000').replace(
      /\/$/,
      '',
    ),
    region: env.MINIO_REGION ?? 'us-east-1',
    bucket: env.MINIO_BUCKET ?? 'ordo',
    accessKey,
    secretKey,
    forcePathStyle: true,
    downloadTtlSeconds,
  };
}
