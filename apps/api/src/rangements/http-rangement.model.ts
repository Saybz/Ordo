import { BadGatewayException } from '@nestjs/common';
import { assistantMessageText, chatCompletionBody } from '../ask/llm-chat';
import type { LlmConfig } from '../ask/llm-config';
import type { RangementInput, RangementModel } from './rangement.model';

const SYSTEM_PROMPT = [
  'Tu proposes où ranger un document administratif parmi les dossiers d’une personne, en français.',
  'Réponds par le chemin seul, sur une ligne, niveaux séparés par « / ». Exemple : Impôts / 2026',
  'Priorité absolue : réutilise un dossier existant de la liste, en recopiant son chemin tel quel.',
  'Ne crée un nouveau nom que s’il n’existe vraiment aucun dossier proche. Un seul niveau neuf au plus.',
  'N’ajoute une année ou un émetteur en sous-dossier que si ce motif apparaît déjà dans la liste (ex. Énergie / EDF).',
  'Noms génériques possibles si création : Impôts, Logement, Énergie, Santé, Banque, Travail, Véhicule, Assurances, Famille.',
  'Pas de nom de personne, pas de numéro de contrat, pas de montant dans un nom de dossier.',
  'Si plusieurs dossiers conviennent également, ou si tu hésites, réponds « aucun ».',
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
          body: JSON.stringify(
            chatCompletionBody(this.config, [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: describe(input) },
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
      choices?: { message?: { content?: unknown } }[];
    };
    const content = assistantMessageText(body.choices?.[0]?.message);
    if (!content) {
      throw new BadGatewayException('Le modèle n’a pas pu répondre');
    }
    return content.slice(0, 1000);
  }
}

function describe({
  title,
  notice,
  folderPaths,
  recentAccepted,
}: RangementInput): string {
  const facts = notice.facts.map((fact) => `- ${fact.label} : ${fact.value}`);
  const folders =
    folderPaths.length > 0
      ? folderPaths.map((path) => `- ${path}`)
      : ['(aucun dossier pour l’instant)'];
  const recent =
    recentAccepted && recentAccepted.length > 0
      ? [
          '',
          'Rangements récemment acceptés (imite ces habitudes si pertinent) :',
          ...recentAccepted.map(
            (row) => `- ${row.type} → ${row.path.join(' / ')}`,
          ),
        ]
      : [];
  return [
    `Titre : ${title}`,
    `Type : ${notice.type}`,
    ...(notice.summary ? [`Résumé : ${notice.summary}`] : []),
    ...(facts.length > 0 ? ['Faits :', ...facts] : []),
    '',
    'Dossiers existants :',
    ...folders,
    ...recent,
  ].join('\n');
}
