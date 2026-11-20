import { parseReturnTo } from '@/lib/nav-return';

/** Files où la fiche Document reste rattachée à l’entrée de liste, pas à Mes documents. */
const QUEUE_NAV = new Set(['/non-lus', '/a-verifier']);

/**
 * `?from=/non-lus` ou `?from=/a-verifier` sur une fiche Document :
 * allume cette entrée plutôt que Mes documents.
 */
function activeQueueNav(
  pathname: string,
  from: string | null | undefined,
): string | null {
  if (!pathname.startsWith('/documents/')) return null;
  const ret = parseReturnTo(from);
  if (!ret || !QUEUE_NAV.has(ret.href)) return null;
  return ret.href;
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
