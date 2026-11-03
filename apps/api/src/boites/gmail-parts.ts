/** Partie MIME d'un message Gmail (format=full). */
export type GmailPart = {
  filename?: string;
  mimeType?: string;
  headers?: { name?: string; value?: string }[];
  body?: { attachmentId?: string; size?: number };
  parts?: GmailPart[];
};

export type GmailAttachmentRef = {
  attachmentId: string;
  filename: string;
  mimeType: string;
  size: number;
  /** Présence d’un Content-ID (souvent logo / bannière inline). */
  contentId: string | null;
  /** Content-Disposition brut, si présent. */
  disposition: string | null;
};

const ALLOWED = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

/** Images sous ce seuil = chrome marketing (icônes, pixels), pas des docs. */
export const MIN_IMAGE_BYTES = 40 * 1024;

const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

/** Sous-chaînes typiques des assets de mail HTML (images seulement). */
const MARKETING_NAME_NEEDLES = [
  'logo',
  'banner',
  'pixel',
  'spacer',
  'tracking',
  'icon',
  'facebook',
  'twitter',
  'linkedin',
  'instagram',
  'whatsapp',
  'newsletter',
  'footer',
  'header',
  'btn_',
  'social',
];

/** Normalise le type MIME annoncé par Gmail (ex. image/jpg). */
export function normalizeMime(
  mime: string | undefined,
  filename: string,
): string {
  const raw = (mime ?? '').trim().toLowerCase();
  if (raw === 'image/jpg') return 'image/jpeg';
  if (ALLOWED.has(raw)) return raw;
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  return EXT_MIME[ext] ?? raw;
}

export function isAllowedMime(mime: string): boolean {
  return ALLOWED.has(mime);
}

export function isImageMime(mime: string): boolean {
  return (
    mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp'
  );
}

function headerValue(part: GmailPart, name: string): string | null {
  const want = name.toLowerCase();
  for (const h of part.headers ?? []) {
    if ((h.name ?? '').toLowerCase() === want) {
      const v = h.value?.trim();
      return v && v.length > 0 ? v : null;
    }
  }
  return null;
}

export function isMarketingImageName(filename: string): boolean {
  const lower = filename.toLowerCase();
  return MARKETING_NAME_NEEDLES.some((n) => lower.includes(n));
}

/**
 * True si la PJ doit devenir un Document.
 * PDF : toujours (MIME déjà allowlisté).
 * Image : pas inline/CID, pas trop petite, pas un nom marketing.
 */
export function shouldImportAttachment(ref: {
  filename: string;
  mimeType: string;
  size: number;
  contentId?: string | null;
  disposition?: string | null;
}): boolean {
  if (!isAllowedMime(ref.mimeType)) return false;
  if (!isImageMime(ref.mimeType)) return true;

  const disposition = (ref.disposition ?? '').toLowerCase();
  if (disposition.includes('inline')) return false;
  if (ref.contentId != null && ref.contentId.length > 0) return false;
  if (ref.size > 0 && ref.size < MIN_IMAGE_BYTES) return false;
  if (isMarketingImageName(ref.filename)) return false;
  return true;
}

/** Pièces jointes avec fichier, récursif. Ignore les parties sans attachmentId. */
export function collectAttachments(
  payload: GmailPart | undefined,
): GmailAttachmentRef[] {
  if (!payload) return [];
  const out: GmailAttachmentRef[] = [];
  walk(payload, out);
  return out;
}

function walk(part: GmailPart, out: GmailAttachmentRef[]): void {
  const filename = part.filename?.trim() ?? '';
  const attachmentId = part.body?.attachmentId;
  if (filename && attachmentId) {
    const mimeType = normalizeMime(part.mimeType, filename);
    out.push({
      attachmentId,
      filename,
      mimeType,
      size: part.body?.size ?? 0,
      contentId: headerValue(part, 'Content-ID'),
      disposition: headerValue(part, 'Content-Disposition'),
    });
  }
  for (const child of part.parts ?? []) walk(child, out);
}
