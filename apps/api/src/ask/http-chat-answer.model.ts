import { BadGatewayException } from '@nestjs/common';
import type { AskSource } from '@ordo/shared-types';
import type { AnswerModel } from './answer-model';
import type { LlmConfig } from './llm-config';

const SYSTEM_PROMPT = [
  'Tu réponds en français, uniquement à partir des extraits numérotés.',
  'Trois phrases courtes au plus, 60 mots au plus : les extraits sont affichés sous ta réponse, ne les recopie pas.',
  'Si la demande est un mot-clé, une adresse ou un nom plutôt qu’une question, réponds en une seule phrase : combien de documents en parlent et lesquels, par leur nature, sans leurs montants.',
  'Chaque affirmation cite le numéro d’extrait entre crochets, par exemple [1].',
  'Tu écris du texte brut : pas de Markdown, pas d’astérisques, pas de titres, pas de liste.',
  'Tu ne dis jamais qu’une clause est illégale.',
  'Si les extraits ne permettent pas de répondre, dis-le en une phrase.',
  'Termine par une ligne seule « Extraits : » suivie des numéros qui répondent à la question, par exemple « Extraits : 1, 3 ».',
  'N’y inscris pas un extrait hors sujet, et n’en parle pas dans le texte.',
].join(' ');

const TIMEOUT_MS = 20_000;

/** Appel HTTP « chat completions » (OpenAI, Mistral). Aucun SDK. */
export class HttpChatAnswerModel implements AnswerModel {
  constructor(
    private readonly config: LlmConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async answer(question: string, sources: AskSource[]): Promise<string> {
    const excerpts = sources
      .map(
        (source, index) =>
          `[${index + 1}] « ${source.title} »${source.location ? ` (${source.location})` : ''}, page ${source.page} : ${source.excerpt}`,
      )
      .join('\n');

    let response: Response;
    try {
      response = await this.fetchImpl(
        `${this.config.baseUrl}/chat/completions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: this.config.model,
            temperature: 0,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              {
                role: 'user',
                content: `Question : ${question}\n\nExtraits :\n${excerpts}`,
              },
            ],
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
    } catch {
      throw new BadGatewayException('Le modèle n’a pas pu répondre');
    }

    if (!response.ok) {
      throw new BadGatewayException('Le modèle n’a pas pu répondre');
    }

    const body = (await response.json()) as {
      choices?: { message?: { content?: unknown } }[];
    };
    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim().length === 0) {
      throw new BadGatewayException('Le modèle n’a pas pu répondre');
    }
    return content.trim().slice(0, 2000);
  }
}
