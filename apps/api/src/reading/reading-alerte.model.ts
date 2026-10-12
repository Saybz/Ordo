/** Le modèle propose des Alertes. Il ne les écrit pas. */
export type ReadingAlerteModel = {
  propose(
    title: string,
    pages: { page: number; text: string }[],
  ): Promise<string>;
};

export const READING_ALERTE_MODEL = Symbol('READING_ALERTE_MODEL');
