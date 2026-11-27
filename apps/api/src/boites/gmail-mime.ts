/**
 * Construit un message RFC 2822 (texte + PJ) pour Gmail drafts.create.
 * Pas de HTML. Headers nettoyés (pas d’injection CRLF).
 */

export type MimeAttachment = {
  filename: string;
  mimeType: string;
  buffer: Buffer;
};

export type BuildMimeInput = {
  from: string;
  to: string[];
  subject: string;
  body: string;
  attachments: MimeAttachment[];
};

/** Retire CR/LF et caractères de contrôle des en-têtes. */
export function sanitizeHeader(value: string): string {
  let cleaned = '';
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    cleaned += code < 32 || code === 127 ? ' ' : ch;
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

/** Parse « a@b.com, c@d.com » → adresses valides uniques. */
export function parseRecipients(raw: string): string[] {
  const parts = raw
    .split(/[,;]/)
    .map((p) => sanitizeHeader(p))
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const lower = p.toLowerCase();
    if (!EMAIL_RE.test(p) || seen.has(lower)) continue;
    seen.add(lower);
    out.push(p);
  }
  return out;
}

function encodeFilename(name: string): string {
  const safe = sanitizeHeader(name) || 'fichier';
  if (/^[\x20-\x7e]+$/.test(safe) && !/[\\"']/.test(safe)) {
    return `filename="${safe}"`;
  }
  const encoded = encodeURIComponent(safe).replace(
    /['()]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `filename*=UTF-8''${encoded}`;
}

function contentTypeFor(mimeType: string): string {
  const t = sanitizeHeader(mimeType) || 'application/octet-stream';
  return t.includes('/') ? t : 'application/octet-stream';
}

/** Message brut (octets ASCII + base64 PJ) prêt pour Gmail `raw` (base64url). */
export function buildRfc2822Mime(input: BuildMimeInput): Buffer {
  const from = sanitizeHeader(input.from);
  const to = input.to.map(sanitizeHeader).filter(Boolean);
  const subject = sanitizeHeader(input.subject) || '(sans objet)';
  const body = input.body.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const boundary = `ordo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const lines: string[] = [
    `From: ${from}`,
    `To: ${to.join(', ')}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
    '',
  ];

  const chunks: Buffer[] = [Buffer.from(lines.join('\r\n'), 'utf8')];

  for (const att of input.attachments) {
    const header = [
      `--${boundary}`,
      `Content-Type: ${contentTypeFor(att.mimeType)}; ${encodeFilename(att.filename)}`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; ${encodeFilename(att.filename)}`,
      '',
      '',
    ].join('\r\n');
    const b64 = att.buffer.toString('base64').replace(/(.{76})/g, '$1\r\n');
    chunks.push(
      Buffer.from(header, 'utf8'),
      Buffer.from(b64, 'ascii'),
      Buffer.from('\r\n', 'utf8'),
    );
  }

  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return Buffer.concat(chunks);
}

export function toGmailRaw(mime: Buffer): string {
  return mime
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
