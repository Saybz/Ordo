import { PDFDocument } from 'pdf-lib';
import type { SignaturePlacement } from '@ordo/shared-types';

/**
 * Pose une image PNG sur des pages PDF.
 * Coords normalisées 0–1, origine coin haut-gauche (UI) → bas-gauche (PDF).
 */
export async function stampSignatureOnPdf(
  pdfBytes: Buffer,
  pngBytes: Buffer,
  placements: SignaturePlacement[],
): Promise<Buffer> {
  const pdf = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const image = await pdf.embedPng(pngBytes);
  const pageCount = pdf.getPageCount();

  for (const placement of placements) {
    if (
      !Number.isInteger(placement.page) ||
      placement.page < 1 ||
      placement.page > pageCount
    ) {
      throw new Error(`page ${placement.page} out of range`);
    }
    for (const key of ['x', 'y', 'width', 'height'] as const) {
      const v = placement[key];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 1) {
        throw new Error(`invalid placement ${key}`);
      }
    }
    if (placement.x + placement.width > 1.0001) {
      throw new Error('placement overflows page width');
    }
    if (placement.y + placement.height > 1.0001) {
      throw new Error('placement overflows page height');
    }

    const page = pdf.getPage(placement.page - 1);
    const { width: pageW, height: pageH } = page.getSize();
    const drawW = placement.width * pageW;
    const drawH = placement.height * pageH;
    const drawX = placement.x * pageW;
    const drawY = pageH - (placement.y + placement.height) * pageH;

    page.drawImage(image, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  const out = await pdf.save({ useObjectStreams: false });
  return Buffer.from(out);
}
