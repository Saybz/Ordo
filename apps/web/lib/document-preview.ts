const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

export type PreviewKind = 'pdf' | 'image' | 'unsupported';

/** Le navigateur dessine un PDF page par page, une image telle quelle. */
export function previewKind(mimeType: string): PreviewKind {
  if (mimeType === 'application/pdf') return 'pdf';
  if (IMAGE_MIME.has(mimeType)) return 'image';
  return 'unsupported';
}

/** `?page=` de la fiche. Une valeur illisible ouvre la page 1. */
export function requestedPreviewPage(raw: string | null): number {
  const page = Number(raw);
  if (!Number.isInteger(page) || page < 1) return 1;
  return page;
}

export function clampPreviewPage(requested: number, pageCount: number): number {
  if (pageCount < 1) return 1;
  return Math.min(Math.max(requested, 1), pageCount);
}

export function documentPageHref(documentId: string, page: number): string {
  const safe = Number.isInteger(page) && page >= 1 ? page : 1;
  return `/documents/${documentId}?page=${safe}`;
}

/** Libellé court du fichier. Le type MIME brut ne s'affiche pas. */
export function fileKindLabel(mimeType: string): string {
  if (mimeType === 'application/pdf') return 'PDF';
  if (IMAGE_MIME.has(mimeType)) return 'Image';
  return 'Fichier';
}

/** Taille affichée (fiche, listes) — o / Ko / Mo. */
export function formatFileSize(sizeBytes: number): string {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) return '—';
  if (sizeBytes < 1024) return `${Math.round(sizeBytes)} o`;
  if (sizeBytes < 1024 * 1024) return `${Math.round(sizeBytes / 1024)} Ko`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} Mo`;
}

const ZOOM_STEPS = [1, 1.5, 2, 3, 4] as const;

export function clampZoom(value: number): number {
  return Math.min(4, Math.max(1, value));
}

/** Passe au palier suivant. Le pincement peut poser une valeur entre les deux. */
export function stepZoom(current: number, direction: 1 | -1): number {
  if (direction > 0) {
    return ZOOM_STEPS.find((step) => step > current + 0.01) ?? 4;
  }
  return [...ZOOM_STEPS].reverse().find((step) => step < current - 0.01) ?? 1;
}

export type SheetBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Largeur de repos de la vue lecture.
 * Un peu plus large que la feuille touchée, jamais plus petite, et jamais bord à bord.
 */
export function readingFrameWidth(
  originWidth: number,
  viewportWidth: number,
): number {
  const side = viewportWidth < 768 ? 16 : 64;
  const cap = Math.min(840, viewportWidth - side * 2);
  const grown = originWidth * 1.08;
  return Math.round(
    Math.min(Math.max(originWidth, grown), Math.max(originWidth, cap)),
  );
}

/** Ramène la feuille de repos sur l'emplacement touché. `translate` puis `scale`, origine au centre. */
export function liftTransform(
  origin: SheetBox,
  resting: SheetBox,
): { x: number; y: number; scale: number } {
  if (resting.width < 1 || origin.width < 1) return { x: 0, y: 0, scale: 1 };
  const scale = origin.width / resting.width;
  const originCx = origin.left + origin.width / 2;
  const originCy = origin.top + origin.height / 2;
  const restCx = resting.left + resting.width / 2;
  const restCy = resting.top + resting.height / 2;
  return { x: originCx - restCx, y: originCy - restCy, scale };
}

/** Le chargement a été annulé : ne plus appeler getPage. */
export function pdfIsOpen(pdf: {
  loadingTask: { destroyed: boolean };
}): boolean {
  try {
    return !pdf.loadingTask.destroyed;
  } catch {
    return false;
  }
}

/** Pages à rasteriser : la page visible, plus un voisin de chaque côté. */
export function pagesToDraw(
  visible: number,
  pageCount: number,
  overscan = 1,
): number[] {
  if (pageCount < 1) return [];
  const page = clampPreviewPage(visible, pageCount);
  const start = Math.max(1, page - overscan);
  const end = Math.min(pageCount, page + overscan);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

/** La page la plus présente dans le cadre. */
export function leadingPage(
  ratios: Iterable<[number, number]>,
  fallback: number,
): number {
  let best = fallback;
  let bestRatio = 0;
  for (const [page, ratio] of ratios) {
    const higher = ratio > bestRatio;
    const sameAndEarlier = ratio === bestRatio && ratio > 0 && page < best;
    if (higher || sameAndEarlier) {
      best = page;
      bestRatio = ratio;
    }
  }
  return best;
}

/** L'Alerte de la page affichée passe devant les autres. */
export function orderAlertesForPage<
  T extends { page: number; priority: string },
>(alertes: readonly T[], page: number): T[] {
  return alertes.toSorted((a, b) => {
    const onPage = Number(a.page !== page) - Number(b.page !== page);
    if (onPage !== 0) return onPage;
    const priority =
      Number(a.priority !== 'urgente') - Number(b.priority !== 'urgente');
    if (priority !== 0) return priority;
    return a.page - b.page;
  });
}
