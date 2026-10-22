/**
 * Retour haptique (progressive enhancement).
 * Android / Chrome oui ; iOS Safari en général non.
 */

function vibrate(pattern: number | number[]): void {
  if (typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}

/** Tap léger : ouverture Demander, succès import, ranger, restaurer… */
export function tapHaptic(ms = 12): void {
  vibrate(ms);
}

/** Pulse un peu plus marqué : mise en Corbeille. */
export function warnHaptic(): void {
  vibrate([14, 36, 14]);
}
