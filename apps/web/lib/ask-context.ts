import type { AskContext } from '@ordo/shared-types';

/**
 * Déduit le contexte Demander depuis l’URL courante.
 * Sert à résoudre « ce document » / « cette démarche ».
 */
export function askContextFromPathname(pathname: string): AskContext {
  const document = pathname.match(/^\/documents\/([^/]+)\/?$/);
  if (document?.[1]) return { documentId: document[1] };

  const folder = pathname.match(/^\/folders\/([^/]+)\/?$/);
  if (folder?.[1]) return { folderId: folder[1] };

  const demarche = pathname.match(/^\/demarches\/([^/]+)\/?$/);
  if (demarche?.[1]) return { demarcheId: demarche[1] };

  return {};
}

/** Query string pour `/demander` (q + ids de contexte). */
export function askContextQuery(context: AskContext): string {
  const parts: string[] = [];
  if (context.documentId) {
    parts.push(`doc=${encodeURIComponent(context.documentId)}`);
  }
  if (context.folderId) {
    parts.push(`folder=${encodeURIComponent(context.folderId)}`);
  }
  if (context.demarcheId) {
    parts.push(`demarche=${encodeURIComponent(context.demarcheId)}`);
  }
  return parts.join('&');
}

export function askContextFromSearchParams(
  get: (key: string) => string | null,
): AskContext {
  const context: AskContext = {};
  const doc = get('doc')?.trim();
  const folder = get('folder')?.trim();
  const demarche = get('demarche')?.trim();
  if (doc) context.documentId = doc;
  if (folder) context.folderId = folder;
  if (demarche) context.demarcheId = demarche;
  return context;
}
