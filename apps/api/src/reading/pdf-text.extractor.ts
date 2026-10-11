import { extractText, getDocumentProxy } from 'unpdf';
import type { ExtractedPage } from './text-extractor';

/** Couche de texte d'un PDF natif. Un scan sans texte → pages vides. */
export async function extractPdfText(bytes: Buffer): Promise<ExtractedPage[]> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf);
  const pages = Array.isArray(text) ? text : [text];
  return pages.map((pageText, index) => ({
    page: index + 1,
    text: pageText ?? '',
  }));
}
