import { BadGatewayException } from '@nestjs/common';
import {
  assistantMessageText,
  chatCompletionBody,
  structuredTailFromReasoning,
} from '../ask/llm-chat';
import type { LlmConfig } from '../ask/llm-config';
import type {
  ComparisonMaterial,
  ComparisonMaterialDocument,
  ComparisonModel,
} from './comparison.model';

const SYSTEM_PROMPT = [
  'Tu compares deux documents administratifs, en français.',
  'Tu ne juges pas le droit et tu ne dis jamais qu’une clause est illégale.',
  'Tu ne dis pas lequel choisir.',
  'Réponds uniquement par des lignes, ou par « aucune » s’il n’y a pas d’écart cité.',
  'Format : écart | libellé | valeur du document 1 | page du document 1 | valeur du document 2 | page du document 2',
  'Un côté sans valeur citée : laisse la valeur et la page vides.',
  'Exemple :',
  'écart | Cotisation annuelle | 212,03 € | 3 | 198,00 € | 2',
  'écart | Franchise | 150 € | 4 | |',
  'D’abord les écarts déjà écrits dans les notices.',
  'Puis chaque écart concret porté par un extrait et absent des faits : consommation, quantité, durée, référence, couverture, ou ce qui est demandé.',
  'Ne t’arrête pas aux seuls faits de la Notice quand les extraits montrent d’autres écarts citables.',
  'N’invente pas une page. N’écris pas de phrase autour.',
].join('\n');

const TIMEOUT_MS = 20_000;

/** Même fournisseur que les Notices. Aucun SDK. */
export class HttpComparisonModel implements ComparisonModel {
  constructor(
    private readonly config: LlmConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async compare(material: ComparisonMaterial): Promise<string> {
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
          body: JSON.stringify(
            chatCompletionBody(this.config, [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: renderMaterial(material) },
            ]),
          ),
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
      choices?: {
        message?: { content?: unknown; reasoning?: unknown };
      }[];
    };
    const message = body.choices?.[0]?.message;
    const content =
      assistantMessageText(message) ??
      (typeof message?.reasoning === 'string'
        ? structuredTailFromReasoning(message.reasoning)
        : null);
    if (!content) {
      throw new BadGatewayException('Le modèle n’a pas pu répondre');
    }
    return content.slice(0, 4000);
  }
}

function renderMaterial(material: ComparisonMaterial): string {
  return material.documents
    .map((document, index) => renderDocument(index + 1, document))
    .join('\n\n');
}

function renderDocument(
  index: number,
  document: ComparisonMaterialDocument,
): string {
  const facts =
    document.facts.length === 0
      ? 'Aucun fait.'
      : document.facts
          .map((fact) => `- page ${fact.page} : ${fact.label} = ${fact.value}`)
          .join('\n');
  const excerpts =
    document.excerpts.length === 0
      ? 'Aucun extrait.'
      : document.excerpts
          .map((excerpt) => `- page ${excerpt.page} : ${excerpt.text}`)
          .join('\n');
  const summary = document.summary ?? 'Pas de résumé.';
  return [
    `Document ${index} — « ${document.title} »`,
    `Type : ${document.type}`,
    `Résumé : ${summary}`,
    'Faits :',
    facts,
    'Extraits :',
    excerpts,
  ].join('\n');
}
