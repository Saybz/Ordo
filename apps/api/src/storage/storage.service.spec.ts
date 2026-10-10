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

  describe('copyObject', () => {
    const fetchMock = jest.fn();
    const originalFetch = global.fetch;

    beforeEach(() => {
      fetchMock.mockReset();
      global.fetch = fetchMock;
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('PUTs the target key with the source as x-amz-copy-source', async () => {
      fetchMock.mockResolvedValue({ ok: true, status: 200 });
      const service = new StorageService(config);

      await service.copyObject(
        'users/u1/documents/d1',
        'users/u1/documents/d2',
      );

      const [url, init] = fetchMock.mock.calls.at(-1) as [
        URL,
        { method: string; headers: Record<string, string> },
      ];
      expect(url.toString()).toBe(
        'http://127.0.0.1:9000/ordo/users/u1/documents/d2',
      );
      expect(init.method).toBe('PUT');
      expect(init.headers['x-amz-copy-source']).toBe(
        '/ordo/users/u1/documents/d1',
      );
    });

    it('throws when MinIO refuses the copy', async () => {
      fetchMock
        .mockResolvedValueOnce({ ok: true, status: 200 })
        .mockResolvedValueOnce({ ok: false, status: 404 });
      const service = new StorageService(config);

      await expect(
        service.copyObject('users/u1/documents/d1', 'users/u1/documents/d2'),
      ).rejects.toThrow('MinIO CopyObject failed: 404');
    });
  });
});
