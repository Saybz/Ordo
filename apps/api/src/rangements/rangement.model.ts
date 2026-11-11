import type { DocumentNotice } from '@ordo/shared-types';

/** Ce que le modèle voit : la Notice et les noms des Folders, jamais le texte des pages. */
export type RangementInput = {
  title: string;
  notice: DocumentNotice;
  folderPaths: string[];
  /** Habitudes récentes (type Notice → chemin déjà rangé). */
  recentAccepted?: { type: string; path: string[] }[];
};

/** Le modèle propose un chemin. Il ne range rien. */
export type RangementModel = {
  propose(input: RangementInput): Promise<string>;
};

export const RANGEMENT_MODEL = Symbol('RANGEMENT_MODEL');
