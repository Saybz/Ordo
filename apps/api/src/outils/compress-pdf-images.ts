import { createCanvas, loadImage, type Image } from '@napi-rs/canvas';
import {
  decodePDFRawStream,
  PDFArray,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  type PDFRef,
} from 'pdf-lib';
import type { CompressLevel } from '@ordo/shared-types';

/**
 * Cibles pour les images embarquées (pas de rasterisation de page).
 * Chaque niveau applique d’abord sa qualité + maxEdge (écart réel entre niveaux),
 * puis ne descend vers qualityMin / minEdgePx que si le flux n’est pas encore plus léger.
 */
export const COMPRESS_LEVELS: Record<
  CompressLevel,
  {
    quality: number;
    qualityMin: number;
    maxEdgePx: number;
    minEdgePx: number;
  }
> = {
  peu: {
    quality: 0.88,
    qualityMin: 0.8,
    maxEdgePx: 2000,
    minEdgePx: 1600,
  },
  moyen: {
    quality: 0.78,
    qualityMin: 0.68,
    maxEdgePx: 1400,
    minEdgePx: 1100,
  },
  beaucoup: {
    quality: 0.62,
    qualityMin: 0.5,
    maxEdgePx: 900,
    minEdgePx: 640,
  },
};

type LevelSettings = (typeof COMPRESS_LEVELS)[CompressLevel];

/**
 * Adapter Node : réencode les images XObject sans Ghostscript.
 * Secours local / CI ; le seam public reste `compressPdf`.
 */
export async function compressPdfImages(
  pdfBytes: Buffer,
  level: CompressLevel,
): Promise<Buffer> {
  const settings = COMPRESS_LEVELS[level];
  const pdf = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

  for (const [ref, obj] of pdf.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    if (obj.dict.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
    await maybeRecompressImage(pdf, ref, obj, settings);
  }

  const bytes = await pdf.save({ useObjectStreams: true });
  return Buffer.from(bytes);
}

async function maybeRecompressImage(
  pdf: PDFDocument,
  ref: PDFRef,
  stream: PDFRawStream,
  settings: LevelSettings,
): Promise<void> {
  const dict = stream.dict;
  if (dict.has(PDFName.of('ImageMask'))) return;

  // Masque : on peut réencoder à dimensions égales, pas réduire le côté.
  const hasMask = dict.has(PDFName.of('SMask')) || dict.has(PDFName.of('Mask'));

  const widthObj = dict.lookup(PDFName.of('Width'));
  const heightObj = dict.lookup(PDFName.of('Height'));
  if (!(widthObj instanceof PDFNumber) || !(heightObj instanceof PDFNumber)) {
    return;
  }
  const srcW = widthObj.asNumber();
  const srcH = heightObj.asNumber();
  if (srcW < 2 || srcH < 2) return;

  const filters = filterNames(dict.lookup(PDFName.of('Filter')));
  const bpc = dict.lookup(PDFName.of('BitsPerComponent'));
  const bits =
    bpc instanceof PDFNumber
      ? bpc.asNumber()
      : filters.includes('DCTDecode')
        ? 8
        : 0;
  if (bits !== 8 && !filters.includes('DCTDecode')) return;

  let sourceBytes: Buffer;
  try {
    if (
      filters.includes('DCTDecode') &&
      filters[filters.length - 1] === 'DCTDecode'
    ) {
      // Dernier filtre = JPEG brut (éventuellement après ASCII85, etc. déjà décodé
      // par pdf-lib dans contents quand un seul DCTDecode).
      if (filters.length === 1) {
        sourceBytes = Buffer.from(stream.contents);
      } else {
        return;
      }
    } else if (filters.length === 0 || onlyFlate(filters)) {
      const cs = colorSpaceName(dict.lookup(PDFName.of('ColorSpace')));
      if (cs !== 'DeviceRGB' && cs !== 'DeviceGray') return;
      const decoded = decodePDFRawStream(stream).decode();
      sourceBytes = rawPixelsToPng(
        decoded,
        srcW,
        srcH,
        cs === 'DeviceGray' ? 1 : 3,
      );
    } else {
      return;
    }
  } catch {
    return;
  }

  const lockedSize = hasMask
    ? { maxEdgePx: Math.max(srcW, srcH), minEdgePx: Math.max(srcW, srcH) }
    : {};

  let encoded: { jpeg: Buffer; width: number; height: number } | null;
  try {
    encoded = await encodeSmallerJpeg(sourceBytes, stream.contents.length, {
      ...settings,
      ...lockedSize,
    });
  } catch {
    return;
  }
  if (!encoded) return;

  const { jpeg, width: outW, height: outH } = encoded;

  const newDict = dict.clone(pdf.context);
  newDict.set(PDFName.of('Filter'), PDFName.of('DCTDecode'));
  newDict.set(PDFName.of('Length'), PDFNumber.of(jpeg.length));
  newDict.set(PDFName.of('Width'), PDFNumber.of(outW));
  newDict.set(PDFName.of('Height'), PDFNumber.of(outH));
  newDict.set(PDFName.of('BitsPerComponent'), PDFNumber.of(8));
  newDict.set(PDFName.of('ColorSpace'), PDFName.of('DeviceRGB'));
  newDict.delete(PDFName.of('DecodeParms'));
  newDict.delete(PDFName.of('Name'));

  pdf.context.assign(ref, PDFRawStream.of(newDict, jpeg));
}

/**
 * Applique la cible du niveau (qualité + maxEdge), puis descend seulement
 * si le résultat n’est pas encore plus léger que l’original.
 */
async function encodeSmallerJpeg(
  imageBytes: Buffer,
  originalLen: number,
  settings: LevelSettings,
): Promise<{ jpeg: Buffer; width: number; height: number } | null> {
  const image = await loadImage(imageBytes);
  const srcW = Math.max(1, Math.round(image.width));
  const srcH = Math.max(1, Math.round(image.height));
  const srcEdge = Math.max(srcW, srcH);

  // 1) Cible du niveau — toujours, pour différencier peu / moyen / beaucoup.
  const targetEdge = Math.min(settings.maxEdgePx, srcEdge);
  const target = dimsForEdge(srcW, srcH, targetEdge);
  const targetJpeg = drawJpeg(
    image,
    target.width,
    target.height,
    clampQuality(settings.quality),
  );
  if (targetJpeg.length < originalLen) {
    return { jpeg: targetJpeg, ...target };
  }

  // 2) Pas assez léger : baisser qualité, puis grand côté, jusqu’au plancher.
  let edgeCap = targetEdge;
  let best: { jpeg: Buffer; width: number; height: number } | null = {
    jpeg: targetJpeg,
    ...target,
  };

  while (edgeCap >= settings.minEdgePx) {
    const { width, height } = dimsForEdge(srcW, srcH, edgeCap);
    for (
      let quality = settings.quality;
      quality >= settings.qualityMin - 1e-9;
      quality -= 0.04
    ) {
      const jpeg = drawJpeg(image, width, height, clampQuality(quality));
      if (jpeg.length < best.jpeg.length) {
        best = { jpeg, width, height };
      }
      if (jpeg.length < originalLen) {
        return { jpeg, width, height };
      }
    }
    if (edgeCap <= settings.minEdgePx) break;
    edgeCap = Math.max(settings.minEdgePx, Math.floor(edgeCap * 0.85));
  }

  if (best.jpeg.length < originalLen) return best;
  return null;
}

function dimsForEdge(
  srcW: number,
  srcH: number,
  edgeCap: number,
): { width: number; height: number } {
  const srcEdge = Math.max(srcW, srcH);
  const scale = Math.min(1, edgeCap / srcEdge);
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  };
}

function clampQuality(q: number): number {
  return Math.min(0.95, Math.max(0.4, q));
}

function drawJpeg(
  image: Image,
  width: number,
  height: number,
  quality: number,
): Buffer {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  return canvas.toBuffer('image/jpeg', quality);
}

function onlyFlate(filters: string[]): boolean {
  return filters.length > 0 && filters.every((f) => f === 'FlateDecode');
}

function filterNames(filter: unknown): string[] {
  if (!filter) return [];
  if (filter instanceof PDFName) {
    return [filter.asString().replace(/^\//, '')];
  }
  if (filter instanceof PDFArray) {
    return filter
      .asArray()
      .filter((v): v is PDFName => v instanceof PDFName)
      .map((v) => v.asString().replace(/^\//, ''));
  }
  return [];
}

function colorSpaceName(cs: unknown): string | null {
  if (cs instanceof PDFName) return cs.asString().replace(/^\//, '');
  return null;
}

/** PNG depuis pixels RGB/Gray bruts, pour ré-encodage via canvas. */
function rawPixelsToPng(
  pixels: Uint8Array,
  width: number,
  height: number,
  channels: 1 | 3,
): Buffer {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(width, height);
  const expected = width * height * channels;
  if (pixels.length < expected) {
    throw new Error('image stream too short');
  }
  for (let i = 0, p = 0; i < width * height; i += 1, p += channels) {
    const o = i * 4;
    if (channels === 1) {
      const g = pixels[p] ?? 0;
      imageData.data[o] = g;
      imageData.data[o + 1] = g;
      imageData.data[o + 2] = g;
    } else {
      imageData.data[o] = pixels[p] ?? 0;
      imageData.data[o + 1] = pixels[p + 1] ?? 0;
      imageData.data[o + 2] = pixels[p + 2] ?? 0;
    }
    imageData.data[o + 3] = 255;
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas.toBuffer('image/png');
}
