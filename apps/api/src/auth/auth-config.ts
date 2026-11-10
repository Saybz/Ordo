import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Inscription ouverte seulement si AUTH_OPEN_REGISTER=true.
 * Prod : false + éventuelle AUTH_REGISTER_INVITE.
 */
export function isRegisterOpen(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.AUTH_OPEN_REGISTER === 'true';
}

/** Clé partagée pour POST /auth/register quand l’inscription n’est pas ouverte. */
export function registerInvite(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const raw = env.AUTH_REGISTER_INVITE?.trim();
  return raw || null;
}

/**
 * Plafond de User role=perso (invite ou open). Défaut 5 si invite posée.
 * 0 ou valeur invalide → 5 quand une invite est configurée, sinon illimité (null).
 */
export function maxPersoUsers(
  env: NodeJS.ProcessEnv = process.env,
): number | null {
  const raw = env.AUTH_MAX_PERSO_USERS?.trim();
  if (raw) {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return registerInvite(env) ? 5 : null;
}

/** Compare la clé fournie à AUTH_REGISTER_INVITE (timing-safe via SHA-256). */
export function inviteMatches(
  provided: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const expected = registerInvite(env);
  if (!expected || provided === undefined) return false;
  const a = createHash('sha256').update(provided, 'utf8').digest();
  const b = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(a, b);
}

/**
 * true si register est autorisé pour ce corps (open OU invite valide).
 * Ne vérifie pas le plafond perso.
 */
export function canRegisterWithInvite(
  invite: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (isRegisterOpen(env)) return true;
  return inviteMatches(invite, env);
}

/** Email du compte démo seedé. Requis pour POST /auth/demo. */
export function demoUserEmail(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const raw = env.ORDO_DEMO_EMAIL?.trim().toLowerCase();
  return raw || null;
}
