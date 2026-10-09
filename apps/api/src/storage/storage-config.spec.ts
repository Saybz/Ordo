import { loadStorageConfig } from './storage-config';

describe('loadStorageConfig', () => {
  it('loads MinIO defaults for local Compose', () => {
    const config = loadStorageConfig({
      MINIO_ROOT_USER: 'ordo',
      MINIO_ROOT_PASSWORD: 'ordo-local',
    });

    expect(config).toEqual({
      endpoint: 'http://127.0.0.1:9000',
      region: 'us-east-1',
      bucket: 'ordo',
      accessKey: 'ordo',
      secretKey: 'ordo-local',
      forcePathStyle: true,
      downloadTtlSeconds: 60,
    });
  });

  it('rejects missing credentials', () => {
    expect(() => loadStorageConfig({})).toThrow(/MINIO_ROOT_USER/);
  });
});
