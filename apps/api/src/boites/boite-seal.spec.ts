import {
  openToken,
  readBoiteState,
  sealToken,
  signBoiteState,
} from './boite-seal';

const key = Buffer.alloc(32, 7);

describe('boite seal', () => {
  it('round-trips a token and hides the plain text', () => {
    const sealed = sealToken('refresh-secret', key);
    expect(sealed).not.toContain('refresh-secret');
    expect(openToken(sealed, key)).toBe('refresh-secret');
  });

  it('rejects a token opened with another key', () => {
    const sealed = sealToken('refresh-secret', key);
    expect(() => openToken(sealed, Buffer.alloc(32, 8))).toThrow();
  });

  it('accepts a fresh state for the same user', () => {
    const state = signBoiteState('user-1', key, 1_000);
    expect(readBoiteState(state, key, 1_000)).toBe('user-1');
  });

  it('rejects an expired or tampered state', () => {
    const state = signBoiteState('user-1', key, 1_000);
    expect(readBoiteState(state, key, 1_000 + 11 * 60 * 1000)).toBeNull();
    expect(readBoiteState('nope', key, 1_000)).toBeNull();
  });
});
