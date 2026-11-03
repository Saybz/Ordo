import { ForbiddenException } from '@nestjs/common';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';

describe('assertDemoAllowsWrite', () => {
  it('allows perso users', () => {
    expect(() =>
      assertDemoAllowsWrite({
        id: 'u1',
        email: 'a@b.c',
        displayName: 'A',
        role: 'perso',
      }),
    ).not.toThrow();
  });

  it('blocks demo users', () => {
    expect(() =>
      assertDemoAllowsWrite({
        id: 'd1',
        email: 'demo@b.c',
        displayName: 'Demo',
        role: 'demo',
      }),
    ).toThrow(ForbiddenException);
  });
});
