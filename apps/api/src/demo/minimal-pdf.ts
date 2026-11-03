/**
 * PDF multipage A4 pour la démo : en-tête, titres, corps avec retours à la ligne
 * et marges. Helvetica + WinAnsi (accents FR).
 */

export type DemoPdfContent = {
  /** Bloc haut de page (émetteur, adresse…). */
  letterhead: string[];
  title: string;
  /** Lignes méta sous le titre (réf, date, destinataire…). */
  meta?: string[];
  sections: Array<{
    heading?: string;
    paragraphs: string[];
  }>;
  footer?: string;
};

export type DemoPdfResult = {
  pdf: Buffer;
  /** Texte par page (pour DocumentPage / recherche), aligné sur le rendu. */
  pageTexts: string[];
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 56;
const MARGIN_TOP = 56;
const MARGIN_BOTTOM = 56;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

/** Largeurs relatives Helvetica (≈ Adobe AFM, unités /1000). */
const HELVETICA_WIDTHS: Record<string, number> = {
  ' ': 278,
  '!': 278,
  '"': 355,
  '#': 556,
  $: 556,
  '%': 889,
  '&': 667,
  "'": 191,
  '(': 333,
  ')': 333,
  '*': 389,
  '+': 584,
  ',': 278,
  '-': 333,
  '.': 278,
  '/': 278,
  '0': 556,
  '1': 556,
  '2': 556,
  '3': 556,
  '4': 556,
  '5': 556,
  '6': 556,
  '7': 556,
  '8': 556,
  '9': 556,
  ':': 278,
  ';': 278,
  '<': 584,
  '=': 584,
  '>': 584,
  '?': 556,
  '@': 1015,
  A: 667,
  B: 667,
  C: 722,
  D: 722,
  E: 667,
  F: 611,
  G: 778,
  H: 722,
  I: 278,
  J: 500,
  K: 667,
  L: 556,
  M: 833,
  N: 722,
  O: 778,
  P: 667,
  Q: 778,
  R: 722,
  S: 667,
  T: 611,
  U: 722,
  V: 667,
  W: 944,
  X: 667,
  Y: 667,
  Z: 611,
  '[': 278,
  '\\': 278,
  ']': 278,
  '^': 469,
  _: 556,
  '`': 333,
  a: 556,
  b: 556,
  c: 500,
  d: 556,
  e: 556,
  f: 278,
  g: 556,
  h: 556,
  i: 222,
  j: 222,
  k: 500,
  l: 222,
  m: 833,
  n: 556,
  o: 556,
  p: 556,
  q: 556,
  r: 333,
  s: 500,
  t: 278,
  u: 556,
  v: 500,
  w: 722,
  x: 500,
  y: 500,
  z: 500,
  '{': 334,
  '|': 260,
  '}': 334,
  '~': 584,
  '€': 556,
  À: 667,
  Á: 667,
  Â: 667,
  Ä: 667,
  Ç: 722,
  È: 667,
  É: 667,
  Ê: 667,
  Ë: 667,
  Î: 278,
  Ï: 278,
  Ô: 778,
  Ù: 722,
  Û: 722,
  Ü: 722,
  à: 556,
  á: 556,
  â: 556,
  ä: 556,
  ç: 500,
  è: 556,
  é: 556,
  ê: 556,
  ë: 556,
  î: 222,
  ï: 222,
  ô: 556,
  ù: 556,
  û: 556,
  ü: 556,
  œ: 778,
  Œ: 944,
  '’': 191,
  '‘': 191,
  '«': 556,
  '»': 556,
  '–': 556,
  '—': 1000,
  '…': 1000,
};

type DrawLine = {
  text: string;
  size: number;
  bold: boolean;
  gapAfter: number;
};

function charWidth(ch: string, size: number, bold: boolean): number {
  const unit = HELVETICA_WIDTHS[ch] ?? 556;
  return ((bold ? unit * 1.02 : unit) * size) / 1000;
}

function wrapLine(text: string, size: number, bold: boolean): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    const width = [...candidate].reduce(
      (sum, ch) => sum + charWidth(ch, size, bold),
      0,
    );
    if (width <= CONTENT_W) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);
    const wordWidth = [...word].reduce(
      (sum, ch) => sum + charWidth(ch, size, bold),
      0,
    );
    if (wordWidth > CONTENT_W) {
      let chunk = '';
      for (const ch of word) {
        const next = chunk + ch;
        const w = [...next].reduce(
          (sum, c) => sum + charWidth(c, size, bold),
          0,
        );
        if (w > CONTENT_W && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = next;
        }
      }
      current = chunk;
    } else {
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function encodeWinAnsi(text: string): string {
  const map: Record<string, number> = {
    '€': 0x80,
    '…': 0x85,
    '‘': 0x91,
    '’': 0x92,
    '“': 0x93,
    '”': 0x94,
    '•': 0x95,
    '–': 0x96,
    '—': 0x97,
    '«': 0xab,
    '»': 0xbb,
    À: 0xc0,
    Á: 0xc1,
    Â: 0xc2,
    Ä: 0xc4,
    Ç: 0xc7,
    È: 0xc8,
    É: 0xc9,
    Ê: 0xca,
    Ë: 0xcb,
    Î: 0xce,
    Ï: 0xcf,
    Ô: 0xd4,
    Ù: 0xd9,
    Û: 0xdb,
    Ü: 0xdc,
    à: 0xe0,
    á: 0xe1,
    â: 0xe2,
    ä: 0xe4,
    ç: 0xe7,
    è: 0xe8,
    é: 0xe9,
    ê: 0xea,
    ë: 0xeb,
    î: 0xee,
    ï: 0xef,
    ô: 0xf4,
    ù: 0xf9,
    û: 0xfb,
    ü: 0xfc,
    œ: 0x9c,
    Œ: 0x8c,
  };
  let out = '';
  for (const ch of text) {
    if (ch === '\\' || ch === '(' || ch === ')') {
      out += `\\${ch}`;
      continue;
    }
    const mapped = map[ch];
    const code = mapped ?? ch.codePointAt(0) ?? 63;
    if (code > 255) {
      out += '?';
      continue;
    }
    if (code < 32 || code === 127 || code >= 128) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
      continue;
    }
    out += String.fromCharCode(code);
  }
  return out;
}

function layoutContent(content: DemoPdfContent): DrawLine[] {
  const lines: DrawLine[] = [];
  for (const row of content.letterhead) {
    for (const wrapped of wrapLine(row, 9, false)) {
      lines.push({ text: wrapped, size: 9, bold: false, gapAfter: 2 });
    }
  }
  lines.push({ text: '', size: 10, bold: false, gapAfter: 14 });
  for (const wrapped of wrapLine(content.title, 16, true)) {
    lines.push({ text: wrapped, size: 16, bold: true, gapAfter: 4 });
  }
  lines.push({ text: '', size: 10, bold: false, gapAfter: 10 });
  for (const row of content.meta ?? []) {
    for (const wrapped of wrapLine(row, 10, false)) {
      lines.push({ text: wrapped, size: 10, bold: false, gapAfter: 2 });
    }
  }
  if ((content.meta?.length ?? 0) > 0) {
    lines.push({ text: '', size: 10, bold: false, gapAfter: 14 });
  }
  for (const section of content.sections) {
    if (section.heading) {
      lines.push({ text: '', size: 10, bold: false, gapAfter: 8 });
      for (const wrapped of wrapLine(section.heading, 11, true)) {
        lines.push({ text: wrapped, size: 11, bold: true, gapAfter: 5 });
      }
    }
    for (const paragraph of section.paragraphs) {
      for (const wrapped of wrapLine(paragraph, 10, false)) {
        lines.push({ text: wrapped, size: 10, bold: false, gapAfter: 3 });
      }
      lines.push({ text: '', size: 10, bold: false, gapAfter: 10 });
    }
  }
  return lines;
}

function paginateDraw(lines: DrawLine[], footer?: string): DrawLine[][] {
  const pages: DrawLine[][] = [];
  let current: DrawLine[] = [];
  let y = PAGE_H - MARGIN_TOP;
  const footerReserve = footer ? 28 : 0;

  const flush = () => {
    pages.push(current);
    current = [];
    y = PAGE_H - MARGIN_TOP;
  };

  for (const line of lines) {
    const textH = line.text ? line.size : 0;
    const needed = textH + line.gapAfter;
    if (y - needed < MARGIN_BOTTOM + footerReserve && current.length > 0) {
      flush();
    }
    current.push(line);
    y -= needed;
  }
  if (current.length > 0 || pages.length === 0) flush();
  return pages;
}

function pageStream(
  lines: DrawLine[],
  pageIndex: number,
  pageCount: number,
  footer?: string,
): string {
  const ops: string[] = [];
  const ruleY = PAGE_H - MARGIN_TOP + 20;
  ops.push('0.6 w');
  ops.push(`${MARGIN_X} ${ruleY} m ${PAGE_W - MARGIN_X} ${ruleY} l S`);
  ops.push('BT');

  let y = PAGE_H - MARGIN_TOP;
  let font: 'F1' | 'F2' | null = null;
  let size = 0;

  const setFont = (bold: boolean, s: number) => {
    const name = bold ? 'F2' : 'F1';
    if (font !== name || size !== s) {
      ops.push(`/${name} ${s} Tf`);
      font = name;
      size = s;
    }
  };

  for (const line of lines) {
    if (line.text) {
      setFont(line.bold, line.size);
      ops.push(
        `1 0 0 1 ${MARGIN_X.toFixed(2)} ${y.toFixed(2)} Tm (${encodeWinAnsi(line.text)}) Tj`,
      );
      y -= line.size + line.gapAfter;
    } else {
      y -= line.gapAfter;
    }
  }

  if (footer) {
    setFont(false, 8);
    const foot = `${footer}  ·  page ${pageIndex + 1} / ${pageCount}`;
    ops.push(
      `1 0 0 1 ${MARGIN_X.toFixed(2)} ${(MARGIN_BOTTOM - 18).toFixed(2)} Tm (${encodeWinAnsi(foot)}) Tj`,
    );
  }
  ops.push('ET');
  return `${ops.join('\n')}\n`;
}

function pagePlainText(
  lines: DrawLine[],
  footer?: string,
  pageLabel?: string,
): string {
  const parts = lines.map((l) => l.text).filter((t) => t.length > 0);
  if (footer) {
    parts.push(footer + (pageLabel ? ` (${pageLabel})` : ''));
  }
  return parts.join('\n');
}

/** Construit un PDF A4 lisible pour la démo + le texte par page. */
export function buildDemoPdf(content: DemoPdfContent): DemoPdfResult {
  const drawLines = layoutContent(content);
  const pages = paginateDraw(drawLines, content.footer);
  const pageCount = pages.length;
  const streams = pages.map((pageLines, i) =>
    pageStream(pageLines, i, pageCount, content.footer),
  );
  const pageTexts = pages.map((pageLines, i) =>
    pagePlainText(pageLines, content.footer, `page ${i + 1}/${pageCount}`),
  );

  const objectBuffers: Buffer[] = [];
  const pushObj = (body: string) => {
    objectBuffers.push(Buffer.from(body, 'latin1'));
  };

  pushObj('1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n');

  const fontReg = 3;
  const fontBold = 4;
  const contentStart = 5;
  const pageStart = 5 + pageCount;
  const kidRefs = Array.from(
    { length: pageCount },
    (_, i) => `${pageStart + i} 0 R`,
  ).join(' ');

  pushObj(
    `2 0 obj<< /Type /Pages /Kids [${kidRefs}] /Count ${pageCount} >>endobj\n`,
  );
  pushObj(
    `${fontReg} 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>endobj\n`,
  );
  pushObj(
    `${fontBold} 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>endobj\n`,
  );

  for (let i = 0; i < pageCount; i++) {
    const stream = streams[i]!;
    const len = Buffer.byteLength(stream, 'latin1');
    pushObj(
      `${contentStart + i} 0 obj<< /Length ${len} >>stream\n${stream}\nendstream endobj\n`,
    );
  }

  for (let i = 0; i < pageCount; i++) {
    pushObj(
      `${pageStart + i} 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Contents ${contentStart + i} 0 R /Resources<< /Font<< /F1 ${fontReg} 0 R /F2 ${fontBold} 0 R >> >> >>endobj\n`,
    );
  }

  let pdf = Buffer.from('%PDF-1.4\n', 'latin1');
  const offsets: number[] = [0];
  for (const obj of objectBuffers) {
    offsets.push(pdf.length);
    pdf = Buffer.concat([pdf, obj]);
  }
  const xrefStart = pdf.length;
  let xref = `xref\n0 ${objectBuffers.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i <= objectBuffers.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer<< /Size ${objectBuffers.length + 1} /Root 1 0 R >>\n`;
  xref += `startxref\n${xrefStart}\n%%EOF\n`;
  pdf = Buffer.concat([pdf, Buffer.from(xref, 'latin1')]);

  return { pdf, pageTexts };
}

/** Compat tests / appels simples. */
export function buildMinimalPdf(lines: string[]): Buffer {
  return buildDemoPdf({
    letterhead: ['Ordo'],
    title: lines[0] ?? 'Document',
    sections: [{ paragraphs: lines.slice(1).length ? lines.slice(1) : ['—'] }],
  }).pdf;
}
