import { getDocumentProxy, renderPageAsImage } from 'unpdf';

/** Échelle de rendu : une page A4 donne ~1200 px de large, assez pour l'OCR. */
const OCR_SCALE = 2;

/** Rend une page d'un PDF (numérotée à partir de 1) en PNG. */
export async function renderPdfPage(
  bytes: Buffer,
  pageNumber: number,
): Promise<Buffer> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const png = await renderPageAsImage(pdf, pageNumber, {
    canvasImport: () => import('@napi-rs/canvas'),
    scale: OCR_SCALE,
  });
  return Buffer.from(png);
}
