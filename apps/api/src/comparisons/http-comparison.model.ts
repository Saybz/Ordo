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

const TIMEOUT_BASE_MS = 20_000;
const TIMEOUT_PER_DOC_MS = 8_000;
const TIMEOUT_MAX_MS = 60_000;

function systemPrompt(count: number): string {
  const pairs = Array.from(
    { length: count },
    (_, i) =>
      `valeur du document ${i + 1} | page du document ${i + 1}`,
  ).join(' | ');
  const exampleAdmin = Array.from({ length: count }, (_, i) => {
    if (i === 0) return '212,03 € | 3';
    if (i === 1) return '198,00 € | 2';
    return ' |';
  }).join(' | ');
  const exampleCv = Array.from({ length: count }, (_, i) => {
    if (i === 0) return 'Français, anglais | 1';
    if (i === 1) return 'Français, hindi | 1';
    if (i === 2) return 'Français | 1';
    return ' |';
  }).join(' | ');

  return [
    `Tu compares ${count} documents (administratifs, CV, devis…), en français.`,
    'Tu ne juges pas le droit et tu ne dis jamais qu’une clause est illégale.',
    'Tu ne dis pas lequel choisir ni lequel embaucher.',
    'Si un objectif de comparaison est fourni, aligne d’abord les critères de cet objectif.',
    'Un écart = un fait alignable, cité par une page visible dans les faits ou les extraits : montant, date, référence, langue, formation, expérience, disponibilité, couverture…',
    'Réponds uniquement par des lignes, ou par « aucune » seulement s’il n’existe vraiment aucun fait citable à aligner.',
    `Format : écart | libellé | ${pairs}`,
    'Un côté sans valeur citée : laisse la valeur et la page vides.',
    'Exemples :',
    `écart | Cotisation annuelle | ${exampleAdmin}`,
    `écart | Langues | ${exampleCv}`,
    'D’abord les écarts déjà écrits dans les notices.',
    'Puis chaque écart concret porté par un extrait.',
    'N’invente pas une page. N’écris pas de phrase autour.',
  ].join('\n');
}

/** Même fournisseur que les Notices. Aucun SDK. */
export class HttpComparisonModel implements ComparisonModel {
  constructor(
    private readonly config: LlmConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async compare(material: ComparisonMaterial): Promise<string> {
    const count = material.documents.length;
    const timeoutMs = Math.min(
      TIMEOUT_MAX_MS,
      TIMEOUT_BASE_MS + Math.max(0, count - 2) * TIMEOUT_PER_DOC_MS,
    );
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
              { role: 'system', content: systemPrompt(count) },
              { role: 'user', content: renderMaterial(material) },
            ]),
          ),
          signal: AbortSignal.timeout(timeoutMs),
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
  const docs = material.documents
    .map((document, index) => renderDocument(index + 1, document))
    .join('\n\n');
  if (!material.focus) return docs;
  return [
    `Objectif de comparaison : ${material.focus}`,
    'Aligne les critères de cet objectif (langues, expérience, disponibilité, montants…) dès qu’ils figurent dans les faits ou les extraits. N’invente pas une page.',
    '',
    docs,
  ].join('\n');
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
