import { getDocumentProxy, renderPageAsImage } from 'unpdf';

/** Échelle de rendu : une page A4 donne ~1200 px de large, assez pour l'OCR. */
export const OCR_PAGE_SCALE = 2;

/** Échelle grille bibliothèque (~240 px de large sur A4). */
export const PREVIEW_PAGE_SCALE = 0.4;

/** Rend une page d'un PDF (numérotée à partir de 1) en PNG. */
export async function renderPdfPage(
  bytes: Buffer,
  pageNumber: number,
  scale: number = OCR_PAGE_SCALE,
): Promise<Buffer> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const png = await renderPageAsImage(pdf, pageNumber, {
    canvasImport: () => import('@napi-rs/canvas'),
    scale,
  });
  return Buffer.from(png);
}
