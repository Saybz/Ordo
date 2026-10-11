import { BadGatewayException } from '@nestjs/common';
import type { LlmConfig } from '../ask/llm-config';
import type { PageEmbedder } from './page-embedder';

const TIMEOUT_MS = 30_000;

type EmbeddingItem = { index?: unknown; embedding?: unknown };

/** POST /embeddings (OpenAI, Groq). Aucun SDK. Le corps d'erreur n'est pas relu. */
export class HttpPageEmbedder implements PageEmbedder {
  readonly enabled = true;

  constructor(
    private readonly config: LlmConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async embed(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    let response: Response;
    try {
      response = await this.fetchImpl(`${this.config.baseUrl}/embeddings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.config.model,
          input: texts,
          encoding_format: 'float',
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new BadGatewayException('Les pages n’ont pas pu être vectorisées');
    }

    if (!response.ok) {
      throw new BadGatewayException('Les pages n’ont pas pu être vectorisées');
    }

    const body = (await response.json()) as { data?: EmbeddingItem[] };
    const data = body.data;
    if (!Array.isArray(data) || data.length !== texts.length) {
      throw new BadGatewayException('Les pages n’ont pas pu être vectorisées');
    }

    const ordered = [...data].sort((a, b) => Number(a.index) - Number(b.index));
    return ordered.map((item) => {
      if (!Array.isArray(item.embedding)) {
        throw new BadGatewayException(
          'Les pages n’ont pas pu être vectorisées',
        );
      }
      return item.embedding.filter(
        (value): value is number => typeof value === 'number',
      );
    });
  }
}
