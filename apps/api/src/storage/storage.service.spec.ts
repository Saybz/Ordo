import { StorageService } from './storage.service';

describe('StorageService', () => {
  const config = {
    endpoint: 'http://127.0.0.1:9000',
    region: 'us-east-1',
    bucket: 'ordo',
    accessKey: 'ordo',
    secretKey: 'ordo-local',
    forcePathStyle: true,
    downloadTtlSeconds: 60,
  };

  it('presigns a GET URL with an expiry', () => {
    const service = new StorageService(config);
    const before = Date.now();
    const { url, expiresAt } = service.presignGetObject(
      'users/u1/documents/d1',
    );

    expect(url).toContain('http://127.0.0.1:9000/ordo/users/u1/documents/d1');
    expect(url).toContain('X-Amz-Signature=');
    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + 60_000 - 50);
  });
});
