/** Préparation d’images pour le scan : chargement, recadrage, resize, JPEG. */

export const SCAN_LONG_EDGE = 1800;
export const SCAN_JPEG_QUALITY = 0.82;
export const SCAN_MAX_BYTES = 20 * 1024 * 1024;

/** Preset « Document » : contraste + légère luminosité (pas d’OpenCV). */
export const DOCUMENT_CONTRAST = 1.28;
export const DOCUMENT_BRIGHTNESS = 10;

export type ScanEnhance = 'none' | 'document';

/** Aperçu CSS approximatif du preset Document (encode = pixels canvas). */
export const DOCUMENT_PREVIEW_FILTER = `contrast(${DOCUMENT_CONTRAST}) brightness(1.06)`;

/** Une composante 0–255 → contraste autour de 128, puis luminosité. */
export function enhanceChannel(
  value: number,
  contrast: number,
  brightness: number,
): number {
  const contrasted = (value - 128) * contrast + 128 + brightness;
  return Math.min(255, Math.max(0, Math.round(contrasted)));
}

export function applyDocumentEnhance(
  imageData: ImageData,
  options?: { contrast?: number; brightness?: number },
): void {
  const contrast = options?.contrast ?? DOCUMENT_CONTRAST;
  const brightness = options?.brightness ?? DOCUMENT_BRIGHTNESS;
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = enhanceChannel(data[i]!, contrast, brightness);
    data[i + 1] = enhanceChannel(data[i + 1]!, contrast, brightness);
    data[i + 2] = enhanceChannel(data[i + 2]!, contrast, brightness);
  }
}

const HEIC_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

export type CropRect = {
  /** Fractions 0–1 relatives à l’image source. */
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ScanImageSource = HTMLImageElement | HTMLCanvasElement;

export function sourcePixelSize(source: ScanImageSource): {
  width: number;
  height: number;
} {
  if (source instanceof HTMLImageElement) {
    return { width: source.naturalWidth, height: source.naturalHeight };
  }
  return { width: source.width, height: source.height };
}

export function isProbablyHeic(file: File): boolean {
  if (HEIC_TYPES.has(file.type.toLowerCase())) return true;
  const name = file.name.toLowerCase();
  return name.endsWith('.heic') || name.endsWith('.heif');
}

export type LoadedScanImage = {
  image: HTMLImageElement;
  /** À appeler quand l’image n’est plus utilisée (ferme le blob). */
  revoke: () => void;
};

export async function loadImageElement(file: File): Promise<LoadedScanImage> {
  if (isProbablyHeic(file)) {
    throw new Error(
      'Le format HEIC n’est pas pris en charge. Dans Réglages iPhone → Appareil photo → Formats, choisissez « Le plus compatible », ou exportez en JPEG.',
    );
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(
          new Error(
            'Impossible de lire cette image. Essayez un JPEG ou un PNG.',
          ),
        );
      el.src = url;
    });
    return {
      image,
      revoke: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export function clampCrop(rect: CropRect): CropRect {
  const x = Math.min(Math.max(rect.x, 0), 0.98);
  const y = Math.min(Math.max(rect.y, 0), 0.98);
  const w = Math.min(Math.max(rect.w, 0.05), 1 - x);
  const h = Math.min(Math.max(rect.h, 0.05), 1 - y);
  return { x, y, w, h };
}

/** Recadre puis redimensionne (long côté ≤ SCAN_LONG_EDGE) en JPEG. */
export async function cropAndEncodeJpeg(
  source: ScanImageSource,
  crop: CropRect,
  options?: {
    longEdge?: number;
    quality?: number;
    enhance?: ScanEnhance;
  },
): Promise<Blob> {
  const longEdge = options?.longEdge ?? SCAN_LONG_EDGE;
  const quality = options?.quality ?? SCAN_JPEG_QUALITY;
  const enhance = options?.enhance ?? 'none';
  const c = clampCrop(crop);
  const { width: srcW, height: srcH } = sourcePixelSize(source);
  const sx = Math.round(c.x * srcW);
  const sy = Math.round(c.y * srcH);
  const sw = Math.max(1, Math.round(c.w * srcW));
  const sh = Math.max(1, Math.round(c.h * srcH));

  const scale = Math.min(1, longEdge / Math.max(sw, sh));
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d', {
    willReadFrequently: enhance !== 'none',
  });
  if (!ctx) throw new Error('Canvas indisponible.');
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);

  if (enhance === 'document') {
    const pixels = ctx.getImageData(0, 0, dw, dh);
    applyDocumentEnhance(pixels);
    ctx.putImageData(pixels, 0, 0);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Encodage JPEG impossible.'))),
      'image/jpeg',
      quality,
    );
  });
  return blob;
}

export function fullCrop(): CropRect {
  return { x: 0, y: 0, w: 1, h: 1 };
}

/** Marge initiale du cadre (évite « tout garder » par défaut). */
export const SUGGESTED_CROP_INSET = 0.06;

/** Cadre un peu rentré — les poignées restent saisissables. */
export function suggestedCrop(inset: number = SUGGESTED_CROP_INSET): CropRect {
  const m = Math.min(Math.max(inset, 0), 0.4);
  return clampCrop({
    x: m,
    y: m,
    w: 1 - m * 2,
    h: 1 - m * 2,
  });
}

/** Rotation horaire 90° (pixels). Le crop doit être réinitialisé après. */
export function rotateImage90Cw(source: ScanImageSource): HTMLCanvasElement {
  const { width: srcW, height: srcH } = sourcePixelSize(source);
  if (srcW < 1 || srcH < 1) {
    throw new Error('Image vide : rotation impossible.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = srcH;
  canvas.height = srcW;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible.');
  ctx.translate(srcH, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

/**
 * Aperçu JPEG réduit (évite toDataURL pleine résolution qui plante
 * sur les photos gallery desktop).
 */
export function previewDataUrl(
  source: ScanImageSource,
  maxEdge = SCAN_LONG_EDGE,
): string {
  const { width: srcW, height: srcH } = sourcePixelSize(source);
  if (srcW < 1 || srcH < 1) return '';
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const dw = Math.max(1, Math.round(srcW * scale));
  const dh = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(source, 0, 0, dw, dh);
  try {
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return '';
  }
}

/** Taille du cadre image dans un viewport parent (object-contain). */
export function fitContainSize(
  parentW: number,
  parentH: number,
  imageAspect: number,
): { width: number; height: number } {
  if (parentW < 1 || parentH < 1 || imageAspect <= 0) {
    return { width: 0, height: 0 };
  }
  const parentAspect = parentW / parentH;
  if (imageAspect > parentAspect) {
    const width = parentW;
    return { width, height: width / imageAspect };
  }
  const height = parentH;
  return { width: height * imageAspect, height };
}
