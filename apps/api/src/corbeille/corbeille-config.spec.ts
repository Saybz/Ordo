import { loadCorbeilleConfig } from './corbeille-config';

describe('loadCorbeilleConfig', () => {
  it('loads secret and default 30-day retention', () => {
    expect(loadCorbeilleConfig({ PURGE_SECRET: 'local-purge-secret' })).toEqual(
      {
        purgeSecret: 'local-purge-secret',
        retentionDays: 30,
      },
    );
  });

  it('rejects a missing purge secret', () => {
    expect(() => loadCorbeilleConfig({})).toThrow(/PURGE_SECRET/);
  });
});
