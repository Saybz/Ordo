import { secondsUntilUtcMidnight } from './demo-llm-limit';

describe('secondsUntilUtcMidnight', () => {
  it('returns seconds until the next UTC day', () => {
    const now = new Date('2026-11-06T23:59:30.000Z');
    expect(secondsUntilUtcMidnight(now)).toBe(30);
  });
});
