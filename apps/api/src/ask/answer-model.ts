import { ServiceUnavailableException } from '@nestjs/common';
import type { AskSource } from '@ordo/shared-types';

/** Le modèle rédige à partir d'extraits déjà filtrés. Il ne choisit pas les sources. */
export type AnswerModel = {
  answer(question: string, sources: AskSource[]): Promise<string>;
};

export const ANSWER_MODEL = Symbol('ANSWER_MODEL');

/** Pas de clé dans `.env` : une question qui a des extraits répond 503. */
export class UnavailableAnswerModel implements AnswerModel {
  answer(): Promise<string> {
    throw new ServiceUnavailableException(
      "Demander à Ordo n'est pas configuré",
    );
  }
}
