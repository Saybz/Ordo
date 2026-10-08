export const healthPath = 'health';

export type HealthResponse = {
  status: 'ok';
};

export function buildHealthResponse(): HealthResponse {
  return { status: 'ok' };
}

export const authPaths = {
  register: 'auth/register',
  login: 'auth/login',
  logout: 'auth/logout',
  me: 'auth/me',
} as const;

/** User exposé au client — jamais le hash du mot de passe. */
export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
};

export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export function toAuthUser(user: AuthUser): AuthUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
  };
}
