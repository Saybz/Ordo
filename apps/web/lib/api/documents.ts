import {
  documentPaths,
  type DocumentARanger,
  type Comparison,
  type CompareDocumentsRequest,
  type CopyDocumentRequest,
  type DocumentDetail,
  type DocumentDownloadResponse,
  type DocumentListLocation,
  type DocumentSearchResult,
  type DocumentSummary,
  type NoticeRattrapageResponse,
  type RangementRattrapageResponse,
  type UpdateDocumentRequest,
} from '@ordo/shared-types';
import { apiFetch, ApiError } from './client';
import { getApiBaseUrl } from './config';

/** Sans `location` : tous les Documents (Favoris, Accueil). `root` : racine « Mes documents ». */
export function listDocuments(options?: {
  location?: DocumentListLocation;
}): Promise<DocumentSummary[]> {
  const path = options?.location
    ? `${documentPaths.root}?location=${options.location}`
    : documentPaths.root;
  return apiFetch<DocumentSummary[]>(path, { method: 'GET' });
}

export function copyDocument(
  id: string,
  body: CopyDocumentRequest,
): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.copy(id), {
    method: 'POST',
    body,
  });
}

/** Toute la bibliothèque du User : texte lu, titre, nom de fichier. */
export function searchDocuments(
  q: string,
  signal?: AbortSignal,
): Promise<DocumentSearchResult[]> {
  return apiFetch<DocumentSearchResult[]>(
    `${documentPaths.recherche}?q=${encodeURIComponent(q)}`,
    { method: 'GET', signal },
  );
}

export function listNonLus(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.nonLus, { method: 'GET' });
}

/** Ouvre la fiche : retire le Document de « Non lus ». */
export function markDocumentOpened(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.ouvert(id), {
    method: 'POST',
  });
}

/** Relance la lecture d'un Document encore Illisible. */
export function rereadDocument(id: string): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.relire(id), {
    method: 'POST',
  });
}

/** Documents prêts qui ont une Notice. */
export function listAvecNotice(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.avecNotice, {
    method: 'GET',
  });
}

/** Documents prêts sans Notice (bouton de rattrapage). */
export function listSansNotice(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.sansNotice, {
    method: 'GET',
  });
}

/** Pose une Notice absente. Le Document reste prêt. */
export function decrireDocument(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.decrire(id), {
    method: 'POST',
  });
}

/** Écarts cités entre ce Document et 1 à 3 autres. Rien n'est enregistré. */
export function compareDocuments(
  id: string,
  documentIds: string[],
  focus?: string | null,
): Promise<Comparison> {
  const body: CompareDocumentsRequest = {
    documentIds,
    ...(focus ? { focus } : {}),
  };
  return apiFetch<Comparison>(documentPaths.comparer(id), {
    method: 'POST',
    body,
  });
}

/** Remplace la Notice d'un Document qui en a déjà une. */
export function redecrireDocument(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.redecrire(id), {
    method: 'POST',
  });
}

/** Retire un fait. Le type et le résumé restent. */
export function ignorerFait(
  documentId: string,
  factId: string,
): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(
    documentPaths.ignorerFait(documentId, factId),
    { method: 'POST' },
  );
}

/** Lance une Notice pour chaque Document prêt qui n'en a pas. */
export function rattraperNotices(): Promise<NoticeRattrapageResponse> {
  return apiFetch<NoticeRattrapageResponse>(documentPaths.noticesRattraper, {
    method: 'POST',
  });
}

/** Prêts à la racine qui n'ont pas encore de proposition. */
export function listSansRangement(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.sansRangement, {
    method: 'GET',
  });
}

/** Lance une proposition pour chaque Document éligible. */
export function rattraperRangements(): Promise<RangementRattrapageResponse> {
  return apiFetch<RangementRattrapageResponse>(
    documentPaths.rangementsRattraper,
    { method: 'POST' },
  );
}

export function listARanger(): Promise<DocumentARanger[]> {
  return apiFetch<DocumentARanger[]>(documentPaths.aRanger, { method: 'GET' });
}

/** Accepte le rangement proposé : crée les Folders manquants et déplace. */
export function rangerDocument(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.ranger(id), { method: 'POST' });
}

/** Écarte le rangement proposé. Le Document reste où il est. */
export function ecarterRangement(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.ecarterRangement(id), {
    method: 'POST',
  });
}

/** « Ce n’est pas un doublon » — retire le bandeau. */
export function ecarterDoublon(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.ecarterDoublon(id), {
    method: 'POST',
  });
}

export function listAVerifier(): Promise<DocumentSummary[]> {
  return apiFetch<DocumentSummary[]>(documentPaths.aVerifier, {
    method: 'GET',
  });
}

export function getDocument(id: string): Promise<DocumentDetail> {
  return apiFetch<DocumentDetail>(documentPaths.byId(id), { method: 'GET' });
}

export function updateDocument(
  id: string,
  body: UpdateDocumentRequest,
): Promise<DocumentSummary> {
  return apiFetch<DocumentSummary>(documentPaths.byId(id), {
    method: 'PATCH',
    body,
  });
}

/** Met le Document en Corbeille (restaurable 30 jours). */
export function deleteDocument(id: string): Promise<void> {
  return apiFetch<void>(documentPaths.byId(id), { method: 'DELETE' });
}

export function downloadDocument(
  id: string,
): Promise<DocumentDownloadResponse> {
  return apiFetch<DocumentDownloadResponse>(documentPaths.download(id), {
    method: 'GET',
  });
}

/** URL same-origin du fichier (proxy `/ordo-api` + cookie session). Toujours absolue. */
export function resolveDocumentFileUrl(downloadPath: string): string {
  const base = getApiBaseUrl().replace(/\/$/, '');
  const path = downloadPath.replace(/^\//, '');
  const joined = `${base}/${path}`.replace(/\/{2,}/g, '/');
  return joined.startsWith('/') ? joined : `/${joined}`;
}

/** Octets du Document pour aperçu — passe par l’API, pas MinIO. */
export async function fetchDocumentBytes(id: string): Promise<Uint8Array> {
  const res = await fetch(resolveDocumentFileUrl(documentPaths.fichier(id)), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new ApiError(res.status, 'Aperçu indisponible.');
  }
  return new Uint8Array(await res.arrayBuffer());
}

export function uploadDocument(
  file: File,
  options?: { title?: string; folderId?: string },
): Promise<DocumentSummary> {
  const formData = new FormData();
  formData.append('file', file);
  if (options?.title) formData.append('title', options.title);
  if (options?.folderId) formData.append('folderId', options.folderId);
  return apiFetch<DocumentSummary>(documentPaths.root, {
    method: 'POST',
    formData,
  });
}
