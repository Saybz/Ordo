import {
  authPaths,
  type AuthUser,
  type LoginRequest,
  type RegisterRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

export function register(body: RegisterRequest): Promise<AuthUser> {
  return apiFetch<AuthUser>(authPaths.register, { method: 'POST', body });
}

export function login(body: LoginRequest): Promise<AuthUser> {
  return apiFetch<AuthUser>(authPaths.login, { method: 'POST', body });
}

/** Entrée démo 1 clic (compte seedé). */
export function loginDemo(): Promise<AuthUser> {
  return apiFetch<AuthUser>(authPaths.demo, { method: 'POST' });
}

export function logout(): Promise<void> {
  return apiFetch<void>(authPaths.logout, { method: 'POST' });
}

export function me(): Promise<AuthUser> {
  return apiFetch<AuthUser>(authPaths.me, { method: 'GET' });
}
