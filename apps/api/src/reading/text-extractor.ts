/** Une page lue, numérotée à partir de 1. */
export type ExtractedPage = {
  page: number;
  text: string;
};

/**
 * Seam d'extraction : bytes + mime → pages.
 * Les adaptateurs PDF / OCR vivent derrière ; les tests injectent un faux.
 */
export type TextExtractor = {
  extract(bytes: Buffer, mimeType: string): Promise<ExtractedPage[]>;
};

export const TEXT_EXTRACTOR = Symbol('TEXT_EXTRACTOR');
