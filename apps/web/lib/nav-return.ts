/**
 * Retour contextuel vers la liste / fiche d’où on a ouvert un Document
 * ou une Comparaison (`?from=`), sans open-redirect.
 */

export type NavReturn = {
  href: string;
  label: string;
};

type Rule = {
  test: (pathname: string) => boolean;
  label: (pathname: string) => string;
};

const RULES: Rule[] = [
  { test: (p) => p === '/', label: () => 'Accueil' },
  { test: (p) => p === '/documents', label: () => 'Documents' },
  { test: (p) => p === '/demarches', label: () => 'Démarches' },
  {
    test: (p) => /^\/demarches\/[^/]+$/.test(p),
    label: () => 'Démarche',
  },
  {
    test: (p) => /^\/documents\/[^/]+\/comparer$/.test(p),
    label: () => 'Comparaison',
  },
  {
    test: (p) => /^\/documents\/[^/]+$/.test(p),
    label: () => 'Document',
  },
  {
    test: (p) => /^\/folders\/[^/]+$/.test(p),
    label: () => 'Dossier',
  },
  { test: (p) => p === '/a-verifier', label: () => 'À vérifier' },
  { test: (p) => p === '/favoris', label: () => 'Favoris' },
  { test: (p) => p === '/non-lus', label: () => 'Non lus' },
  { test: (p) => p === '/recents', label: () => 'Récents' },
  { test: (p) => p === '/a-ranger', label: () => 'À ranger' },
  { test: (p) => p === '/demander', label: () => 'Demander' },
];

/** Chemin relatif sûr, ou null. */
export function sanitizeReturnTo(
  raw: string | null | undefined,
): string | null {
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
    /[\n\r]/.test(decoded)
  ) {
    return null;
  }
  return decoded;
}

function pathnameOf(href: string): string {
  const q = href.indexOf('?');
  const h = href.indexOf('#');
  let end = href.length;
  if (q >= 0) end = Math.min(end, q);
  if (h >= 0) end = Math.min(end, h);
  return href.slice(0, end);
}

/** `from` allowlisté → lien + libellé. Sinon null (comportement par défaut). */
export function parseReturnTo(
  raw: string | null | undefined,
): NavReturn | null {
  const href = sanitizeReturnTo(raw);
  if (!href) return null;
  const pathname = pathnameOf(href);
  // Query autorisée seulement pour la Comparaison (`?avec=`).
  if (href.includes('?') && !/^\/documents\/[^/]+\/comparer$/.test(pathname)) {
    return null;
  }
  const rule = RULES.find((r) => r.test(pathname));
  if (!rule) return null;
  return { href, label: rule.label(pathname) };
}

/**
 * Chemin courant utilisable comme `from` (listes / fiches de contexte).
 * Pas une fiche Document seule — le fil d’Ariane y suffit déjà.
 */
export function returnPathFor(pathname: string): string | null {
  const path = pathnameOf(pathname);
  if (/^\/documents\/[^/]+$/.test(path)) return null;
  return parseReturnTo(path)?.href ?? null;
}

/** Retour déjà dans la bibliothèque : pas de préfixe « ← … · » sur la fiche. */
export function isLibraryReturnPath(href: string): boolean {
  const path = pathnameOf(href);
  return path === '/documents' || /^\/folders\/[^/]+$/.test(path);
}

/** Ajoute `?from=` si le retour est sûr. Ne remplace pas un `from` déjà présent. */
export function withReturnTo(
  href: string,
  returnTo: string | null | undefined,
): string {
  const safe = sanitizeReturnTo(returnTo);
  if (!safe || !parseReturnTo(safe)) return href;
  const q = href.indexOf('?');
  const h = href.indexOf('#');
  const pathEnd = q >= 0 ? q : h >= 0 ? h : href.length;
  const path = href.slice(0, pathEnd);
  const query = q >= 0 ? href.slice(q + 1, h >= 0 ? h : undefined) : '';
  const hash = h >= 0 ? href.slice(h) : '';
  const params = new URLSearchParams(query);
  if (params.has('from')) return href;
  params.set('from', safe);
  const next = params.toString();
  return `${path}?${next}${hash}`;
}
