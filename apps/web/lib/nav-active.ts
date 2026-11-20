/** Files où la fiche Document reste rattachée à l’entrée de liste, pas à Mes documents. */
const QUEUE_NAV = new Set(['/non-lus', '/a-verifier']);

/**
 * `?from=` exact allowlisté (mêmes garde-fous que `sanitizeReturnTo`, sans import
 * pour rester chargeable sous `node --test --experimental-strip-types`).
 */
function parseQueueFrom(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw.trim());
  } catch {
    return null;
  }
  if (
    !decoded.startsWith('/') ||
    decoded.startsWith('//') ||
    decoded.includes('://') ||
    /[\n\r?]/.test(decoded)
  ) {
    return null;
  }
  return QUEUE_NAV.has(decoded) ? decoded : null;
}

/**
 * `?from=/non-lus` ou `?from=/a-verifier` sur une fiche Document :
 * allume cette entrée plutôt que Mes documents.
 */
function activeQueueNav(
  pathname: string,
  from: string | null | undefined,
): string | null {
  if (!pathname.startsWith('/documents/')) return null;
  return parseQueueFrom(from);
}

/**
 * Un dossier ou un détail Document reste rattaché à « Mes documents »,
 * sauf triage Non lus / À vérifier (`?from=`).
 */
export function isNavItemActive(
  href: string,
  pathname: string,
  from?: string | null,
): boolean {
  const queue = activeQueueNav(pathname, from);
  if (queue) {
    if (href === queue) return true;
    if (href === '/documents') return false;
  }

  if (href === '/') return pathname === '/';
  if (href === '/documents') {
    return pathname.startsWith('/documents') || pathname.startsWith('/folders');
  }
  if (href === '/demarches') {
    return pathname === '/demarches' || pathname.startsWith('/demarches/');
  }
  return pathname.startsWith(href);
}
