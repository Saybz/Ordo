import { UnauthorizedException } from '@nestjs/common';
import { PURGE_SECRET_HEADER, PurgeSecretGuard } from './purge-secret.guard';

describe('PurgeSecretGuard', () => {
  const config = { purgeSecret: 'local-purge-secret', retentionDays: 30 };
  const guard = new PurgeSecretGuard(config);

  it('allows a matching purge secret header', () => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          header: (name: string) =>
            name === PURGE_SECRET_HEADER ? 'local-purge-secret' : undefined,
        }),
      }),
    };

    expect(guard.canActivate(ctx as never)).toBe(true);
  });

  it('rejects a missing or wrong secret', () => {
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({
          header: () => 'wrong',
        }),
      }),
    };

    expect(() => guard.canActivate(ctx as never)).toThrow(
      UnauthorizedException,
    );
  });
});
