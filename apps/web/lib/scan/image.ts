/** Préparation d’images pour le scan : chargement, recadrage, resize, JPEG. */

export const SCAN_LONG_EDGE = 1800;
export const SCAN_JPEG_QUALITY = 0.82;
export const SCAN_MAX_BYTES = 20 * 1024 * 1024;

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

export function isProbablyHeic(file: File): boolean {
  if (HEIC_TYPES.has(file.type.toLowerCase())) return true;
  const name = file.name.toLowerCase();
  return name.endsWith('.heic') || name.endsWith('.heif');
}

export async function loadImageElement(file: File): Promise<HTMLImageElement> {
  if (isProbablyHeic(file)) {
    throw new Error(
      'Le format HEIC n’est pas pris en charge. Dans Réglages iPhone → Appareil photo → Formats, choisissez « Le plus compatible », ou exportez en JPEG.',
    );
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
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
    return img;
  } finally {
    URL.revokeObjectURL(url);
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
  source: HTMLImageElement | HTMLCanvasElement,
  crop: CropRect,
  options?: { longEdge?: number; quality?: number },
): Promise<Blob> {
  const longEdge = options?.longEdge ?? SCAN_LONG_EDGE;
  const quality = options?.quality ?? SCAN_JPEG_QUALITY;
  const c = clampCrop(crop);
  const srcW =
    source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH =
    source instanceof HTMLImageElement ? source.naturalHeight : source.height;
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
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible.');
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);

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
