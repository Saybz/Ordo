import type { CompressLevel } from '@ordo/shared-types';
import {
  compressWithGhostscript,
  isGhostscriptAvailable,
} from './compress-pdf-ghostscript';
import { compressPdfImages } from './compress-pdf-images';

/**
 * Seam public de compression PDF.
 *
 * Perso (v1+) : Ghostscript si disponible, sinon images Node.
 * Ne renvoie jamais un fichier plus lourd que la source (GS peut gonfler
 * un PDF déjà minuscule / surtout vectoriel).
 * SaaS ultérieur : remplacer l’adapter GS sans changer OutilsService / le web.
 */
export async function compressPdf(
  pdfBytes: Buffer,
  level: CompressLevel,
): Promise<Buffer> {
  if (await isGhostscriptAvailable()) {
    try {
      const withGs = await compressWithGhostscript(pdfBytes, level);
      if (withGs.length < pdfBytes.length) return withGs;
    } catch {
      // GS absent/cassé → secours images.
    }
  }

  try {
    const withImages = await compressPdfImages(pdfBytes, level);
    if (withImages.length < pdfBytes.length) return withImages;
  } catch {
    // ignore
  }

  return pdfBytes;
}

export { COMPRESS_LEVELS } from './compress-pdf-images';
export { GS_COMPRESS_LEVELS } from './compress-pdf-ghostscript';
