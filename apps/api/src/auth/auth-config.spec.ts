import {
  canRegisterWithInvite,
  inviteMatches,
  isRegisterOpen,
  maxPersoUsers,
  registerInvite,
} from './auth-config';

describe('auth-config register invite', () => {
  const base = { ...process.env };

  afterEach(() => {
    process.env = { ...base };
  });

  it('treats only AUTH_OPEN_REGISTER=true as open', () => {
    expect(isRegisterOpen({ AUTH_OPEN_REGISTER: 'true' })).toBe(true);
    expect(isRegisterOpen({ AUTH_OPEN_REGISTER: 'false' })).toBe(false);
    expect(isRegisterOpen({})).toBe(false);
  });

  it('reads trimmed invite and defaults max perso to 5 when invite is set', () => {
    expect(registerInvite({ AUTH_REGISTER_INVITE: '  secret-key  ' })).toBe(
      'secret-key',
    );
    expect(maxPersoUsers({ AUTH_REGISTER_INVITE: 'x' })).toBe(5);
    expect(maxPersoUsers({})).toBeNull();
    expect(
      maxPersoUsers({
        AUTH_REGISTER_INVITE: 'x',
        AUTH_MAX_PERSO_USERS: '8',
      }),
    ).toBe(8);
  });

  it('matches invite timing-safe and allows register via invite when closed', () => {
    const env = {
      AUTH_OPEN_REGISTER: 'false',
      AUTH_REGISTER_INVITE: 'ordo-invite-1',
    };
    expect(inviteMatches('ordo-invite-1', env)).toBe(true);
    expect(inviteMatches('wrong', env)).toBe(false);
    expect(inviteMatches(undefined, env)).toBe(false);
    expect(canRegisterWithInvite('ordo-invite-1', env)).toBe(true);
    expect(canRegisterWithInvite('wrong', env)).toBe(false);
    expect(
      canRegisterWithInvite(undefined, { AUTH_OPEN_REGISTER: 'true' }),
    ).toBe(true);
  });
});
