export type DemoLlmLimitCode = 'demo_llm_ip' | 'demo_llm_daily';

export type DemoLimitInfo = {
  code: DemoLlmLimitCode;
  retryAfterSeconds: number;
};

/** Extrait une limitation démo depuis une erreur API (429 + code). */
export function demoLimitFromError(error: unknown): DemoLimitInfo | null {
  if (!error || typeof error !== 'object') return null;
  const e = error as {
    status?: unknown;
    code?: unknown;
    retryAfterSeconds?: unknown;
  };
  if (e.status !== 429) return null;
  if (e.code !== 'demo_llm_ip' && e.code !== 'demo_llm_daily') return null;
  const retry =
    typeof e.retryAfterSeconds === 'number' && e.retryAfterSeconds > 0
      ? Math.floor(e.retryAfterSeconds)
      : defaultRetry(e.code);
  return { code: e.code, retryAfterSeconds: retry };
}

function defaultRetry(code: DemoLlmLimitCode): number {
  return code === 'demo_llm_ip' ? 60 : 60 * 60;
}

/** Libellé rassurant : limitation démo, pas un bug. */
export function demoLimitTitle(code: DemoLlmLimitCode): string {
  return code === 'demo_llm_daily'
    ? 'Quota démo du jour atteint'
    : 'Rythme démo atteint';
}

export function demoLimitBody(code: DemoLlmLimitCode): string {
  return code === 'demo_llm_daily'
    ? 'Ce n’est pas un problème de l’app : la démo partage un budget de demandes pour la journée. Revenez demain, ou connectez-vous avec un compte perso.'
    : 'Ce n’est pas un problème de l’app : la démo limite le rythme des demandes pour rester fluide pour tout le monde.';
}

export function formatRetryLabel(seconds: number): string {
  if (seconds <= 0) return 'Vous pouvez réessayer.';
  if (seconds < 60) {
    return `Réessayez dans ${seconds} s.`;
  }
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 120) {
    return `Réessayez dans environ ${minutes} min.`;
  }
  const hours = Math.ceil(seconds / 3600);
  return `Réessayez dans environ ${hours} h.`;
}
