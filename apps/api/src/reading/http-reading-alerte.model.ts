import { BadGatewayException } from '@nestjs/common';
import type { LlmConfig } from '../ask/llm-config';
import type { ReadingAlerteModel } from './reading-alerte.model';

const SYSTEM_PROMPT = [
  'Tu signales, en français, ce qui demande une action dans les pages fournies.',
  'Tu ne juges pas le droit et tu ne dis jamais qu’une clause est illégale.',
  'Réponds uniquement par des lignes. Le premier champ est le numéro de page, comme dans cet exemple :',
  '1 | urgente | 2026-05-02 | Reste à payer 40 euros avant le 2 mai',
  '2 | a_noter | Renouveler l’attestation',
  'urgente seulement si la page donne une date limite ou une somme encore due.',
  'Pour une urgente, le troisième champ est la date limite au format AAAA-MM-JJ. S’il n’y a pas de date, omets ce champ.',
  'a_noter seulement si la page demande un geste précis, sans montant ni date : renouveler, envoyer une pièce, un rendez-vous.',
  'N’alerte pas une clause générale : pénalité de retard, garantie légale, conditions générales, mentions légales.',
  'Trois lignes au plus. Si rien ne mérite une alerte, réponds « aucune ».',
  'N’écris pas le mot page, seulement son numéro.',
].join(' ');

const TIMEOUT_MS = 20_000;

/** Même fournisseur que « Demander à Ordo ». Aucun SDK. */
export class HttpReadingAlerteModel implements ReadingAlerteModel {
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
