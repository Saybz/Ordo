import { parseWebOrigins, primaryWebOrigin } from './web-origins';

describe('parseWebOrigins', () => {
  it('splits a comma-separated list and trims', () => {
    expect(
      parseWebOrigins(' http://localhost:3000 , http://192.168.1.60:3000 '),
    ).toEqual(['http://localhost:3000', 'http://192.168.1.60:3000']);
  });

  it('falls back to localhost', () => {
    expect(parseWebOrigins(undefined)).toEqual(['http://localhost:3000']);
    expect(parseWebOrigins('')).toEqual(['http://localhost:3000']);
  });

  it('picks the first origin for OAuth redirects', () => {
    expect(
      primaryWebOrigin('http://localhost:3000,http://192.168.1.60:3000'),
    ).toBe('http://localhost:3000');
  });
});
