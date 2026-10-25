import { createCanvas, loadImage } from '@napi-rs/canvas';
import {
  PREVIEW_PAGE_SCALE,
  renderPdfPage,
} from './pdf-page-renderer';

const IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const THUMB_MAX_WIDTH = 240;
const JPEG_QUALITY = 0.72;

/** Clé MinIO de l’aperçu, dérivée du fichier (jamais exposée au web). */
export function previewStorageKey(documentStorageKey: string): string {
  return `${documentStorageKey}.apercu.jpg`;
}

/**
 * JPEG page 1 (PDF) ou image réduite. `null` si le mime n’a pas d’aperçu.
 * Réutilise le rendu PDF déjà posé pour l’OCR (unpdf + @napi-rs/canvas).
 */
export async function buildDocumentPreviewJpeg(
  bytes: Buffer,
  mimeType: string,
): Promise<Buffer | null> {
  if (mimeType === 'application/pdf') {
    const png = await renderPdfPage(bytes, 1, PREVIEW_PAGE_SCALE);
    return pngToJpegFit(png, THUMB_MAX_WIDTH);
  }
  if (IMAGE_MIME.has(mimeType)) {
    return pngToJpegFit(bytes, THUMB_MAX_WIDTH);
  }
  return null;
}

async function pngToJpegFit(
  imageBytes: Buffer,
  maxWidth: number,
): Promise<Buffer> {
  const img = await loadImage(imageBytes);
  const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toBuffer('image/jpeg', JPEG_QUALITY);
}
