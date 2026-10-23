import type { AskActionKind } from '@ordo/shared-types';

export type AskIntentAnswer = { type: 'answer' };

export type AskIntentComparer = {
  type: 'comparer';
  action: 'comparer';
  /** Vrai si la phrase pointe le document de la page (« ce document »). */
  usesCurrentDocument: boolean;
  /** Reste de la question pour la recherche (ex. « devis cuisine »). */
  searchQuery: string;
};

export type AskIntentDemarche = {
  type: 'creer_demarche';
  action: 'creer_demarche';
  usesCurrentDocument: boolean;
  /** Nom proposé, déjà trimé. */
  name: string;
};

export type AskIntent = AskIntentAnswer | AskIntentComparer | AskIntentDemarche;

const COMPARE_RE = /\b(compare[rz]?|comparaison)\b/i;
const DEMARCHE_RE =
  /\b(cr[ée]e[rz]?|ouvrir|lance[rz]?)\b.{0,40}\b(d[ée]marche)\b|\b(nouvelle)\s+(d[ée]marche)\b/i;
const CURRENT_DOC_RE =
  /\b(ce|cet|cette|le\s+pr[ée]sent)\s+(document|fichier|devis|contrat|facture|pi[èe]ce)\b|\b(celui[- ]ci|celle[- ]ci)\b/i;

/**
 * Classe une question Demander : action du catalogue ou réponse citée.
 * Heuristique déterministe (pas de LLM) pour rester fiable et gratuit.
 */
export function parseAskIntent(raw: string): AskIntent {
  const question = raw.trim();
  if (!question) return { type: 'answer' };

  if (COMPARE_RE.test(question)) {
    return parseComparer(question);
  }
  if (DEMARCHE_RE.test(question) || /^\s*d[ée]marche\b/i.test(question)) {
    return parseDemarche(question);
  }
  return { type: 'answer' };
}

function parseComparer(question: string): AskIntentComparer {
  const usesCurrentDocument = CURRENT_DOC_RE.test(question);
  let search = question;
  search = search.replace(COMPARE_RE, ' ');
  search = search.replace(CURRENT_DOC_RE, ' ');
  search = search.replace(
    /\b(moi|avec|un|une|autre|et|le|la|les|du|de|des|au|aux|mon|ma|mes)\b/gi,
    ' ',
  );
  search = search.replace(/[?!.]+/g, ' ');
  search = collapse(search);
  return {
    type: 'comparer',
    action: 'comparer',
    usesCurrentDocument,
    searchQuery: search,
  };
}

function parseDemarche(question: string): AskIntentDemarche {
  const usesCurrentDocument = CURRENT_DOC_RE.test(question);
  let name = question;
  name = name.replace(DEMARCHE_RE, ' ');
  name = name.replace(/^\s*d[ée]marche\b/i, ' ');
  name = name.replace(CURRENT_DOC_RE, ' ');
  name = name.replace(
    /\b(moi|une|un|la|le|les|pour|avec|nomm[ée]e?|appel[ée]e?)\b/gi,
    ' ',
  );
  name = name.replace(/[?!.]+/g, ' ');
  name = collapse(name);
  if (!name) name = 'Nouvelle démarche';
  return {
    type: 'creer_demarche',
    action: 'creer_demarche',
    usesCurrentDocument,
    name: name.slice(0, 80),
  };
}

function collapse(value: string): string {
  return value
    .replace(/[-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAskActionKind(value: string): value is AskActionKind {
  return value === 'comparer' || value === 'creer_demarche';
}
