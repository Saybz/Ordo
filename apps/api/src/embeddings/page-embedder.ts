export const PAGE_EMBEDDER = Symbol('PAGE_EMBEDDER');

/** Transforme des textes en vecteurs. N'écrit rien en base. */
export interface PageEmbedder {
  readonly enabled: boolean;
  embed(texts: string[]): Promise<number[][]>;
}

export class DisabledPageEmbedder implements PageEmbedder {
  readonly enabled = false;

  embed(): Promise<number[][]> {
    return Promise.resolve([]);
  }
}
