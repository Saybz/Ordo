import { BadGatewayException } from '@nestjs/common';
import type { LlmConfig } from '../ask/llm-config';
import type { RangementInput, RangementModel } from './rangement.model';

const SYSTEM_PROMPT = [
  'Tu proposes où ranger un document administratif parmi les dossiers d’une personne, en français.',
  'Réponds par le chemin seul, sur une ligne, niveaux séparés par « / ». Exemple : Impôts / 2026',
  'Si un dossier existant convient, recopie son chemin tel qu’il est écrit dans la liste.',
  'Sinon, propose un chemin court, d’un à trois niveaux, avec des noms génériques : Impôts, Logement, Énergie, Santé, Banque, Travail, Véhicule, Assurances, Famille. Une année peut servir de dernier niveau.',
  'Pas de nom de personne, pas de numéro de contrat, pas de montant dans un nom de dossier.',
  'Si rien ne convient, réponds « aucun ».',
].join('\n');

const TIMEOUT_MS = 20_000;

/** Même fournisseur que la Notice. Aucun SDK. */
export class HttpRangementModel implements RangementModel {
  constructor(
    private readonly config: LlmConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async propose(input: RangementInput): Promise<string> {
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
              { role: 'user', content: describe(input) },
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
    return content.trim().slice(0, 1000);
  }
}

function describe({ title, notice, folderPaths }: RangementInput): string {
  const facts = notice.facts.map((fact) => `- ${fact.label} : ${fact.value}`);
  const folders =
    folderPaths.length > 0
      ? folderPaths.map((path) => `- ${path}`)
      : ['(aucun dossier pour l’instant)'];
  return [
    `Titre : ${title}`,
    `Type : ${notice.type}`,
    ...(notice.summary ? [`Résumé : ${notice.summary}`] : []),
    ...(facts.length > 0 ? ['Faits :', ...facts] : []),
    '',
    'Dossiers existants :',
    ...folders,
  ].join('\n');
}
