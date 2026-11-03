/**
 * Inscription ouverte seulement si AUTH_OPEN_REGISTER=true.
 * Prod (deux comptes figés) : false ou absent.
 */
export function isRegisterOpen(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.AUTH_OPEN_REGISTER === 'true';
}

/** Email du compte démo seedé. Requis pour POST /auth/demo. */
export function demoUserEmail(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  const raw = env.ORDO_DEMO_EMAIL?.trim().toLowerCase();
  return raw || null;
}
