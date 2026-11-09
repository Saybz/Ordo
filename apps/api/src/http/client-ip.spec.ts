import { clientIp } from './client-ip';

describe('clientIp', () => {
  it('prefers the first X-Forwarded-For hop', () => {
    const req = {
      headers: { 'x-forwarded-for': '203.0.113.1, 10.0.0.1' },
      ip: '10.0.0.2',
      socket: { remoteAddress: '10.0.0.2' },
    };
    expect(clientIp(req as never)).toBe('203.0.113.1');
  });

  it('falls back to req.ip', () => {
    const req = {
      headers: {},
      ip: '127.0.0.1',
      socket: { remoteAddress: '::1' },
    };
    expect(clientIp(req as never)).toBe('127.0.0.1');
  });
});
