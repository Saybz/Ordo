/** Partie MIME d'un message Gmail (format=full). */
export type GmailPart = {
  filename?: string;
  mimeType?: string;
  body?: { attachmentId?: string; size?: number };
  parts?: GmailPart[];
};

export type GmailAttachmentRef = {
  attachmentId: string;
  filename: string;
  mimeType: string;
  size: number;
};

const ALLOWED = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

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
    });
  }
  for (const child of part.parts ?? []) walk(child, out);
}
