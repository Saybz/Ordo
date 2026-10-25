import { BadGatewayException } from '@nestjs/common';
import type { LlmConfig } from '../ask/llm-config';
import type { ReadingNoticeModel } from './reading-notice.model';

const SYSTEM_PROMPT = [
  'Tu décris un document administratif, en français.',
  'Tu ne juges pas le droit et tu ne dis jamais qu’une clause est illégale.',
  'Réponds uniquement par des lignes séparées. Une information par ligne.',
  'Exemple :',
  'type | Facture',
  'titre | Facture EDF mars 2025',
  'fait | 1 | Émetteur | EDF',
  'fait | 2 | Reste à payer | 40 euros',
  'résumé | La mairie demande de renouveler l’attestation.',
  'Le type tient en un ou deux mots : Facture, Bail, Contrat, Attestation, Avis, Courrier.',
  'La ligne titre est obligatoire : un intitulé court pour la bibliothèque (max ~12 mots), sans extension de fichier, sans hash ni UUID.',
  'Quatre faits au plus. Chaque fait est une personne, une date ou une somme : émetteur, destinataire, date du document, période, date limite, total, déjà réglé, reste à payer.',
  'N’extrais pas une clause générale.',
  'Format strict : fait | numéro de page | libellé | valeur.',
  'La ligne résumé est obligatoire. Deux phrases. Elle dit ce qu’est le papier, entre qui, et ce qu’il demande ou constate.',
  'Si tu ne peux pas dire de quoi parle le papier, réponds « aucune ».',
].join('\n');

const TIMEOUT_MS = 20_000;

/** Même fournisseur que les Alertes. Aucun SDK. */
export class HttpReadingNoticeModel implements ReadingNoticeModel {
  constructor(
    private readonly config: LlmConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async propose(
    title: string,
    pages: { page: number; text: string }[],
  ): Promise<string> {
    const listed = pages
      .map((page) => `Page ${page.page} : ${page.text}`)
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
              { role: 'user', content: `Titre : ${title}\n\n${listed}` },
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
    return content.trim().slice(0, 4000);
  }
}
