/** Le modèle propose une Notice. Il ne l'écrit pas. */
export type ReadingNoticeModel = {
  propose(
    title: string,
    pages: { page: number; text: string }[],
  ): Promise<string>;
};

export const READING_NOTICE_MODEL = Symbol('READING_NOTICE_MODEL');
