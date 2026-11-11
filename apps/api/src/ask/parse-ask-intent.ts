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

export type AskIntentAddToDemarche = {
  type: 'ajouter_a_demarche';
  action: 'ajouter_a_demarche';
  usesCurrentDocument: boolean;
  /** Nom / fragment pour retrouver la Démarche, déjà trimé. */
  demarcheQuery: string;
};

export type AskIntent =
  | AskIntentAnswer
  | AskIntentComparer
  | AskIntentDemarche
  | AskIntentAddToDemarche;

/** Suggestion affichée quand le sens est proche d’une action sans match ferme. */
export type AskIntentSuggestion = {
  action: AskActionKind;
  label: string;
  /** Reformulation à renvoyer à propose. */
  question: string;
};

const COMPARE_RE = /\b(compare[rz]?|comparaison|comparer|comparé|comparée)\b/i;
const HAS_DEMARCHE = /\bd[ée]marche\b/i;
/** Question factuelle *sur* une démarche existante → réponse citée, pas création. */
const FACTUAL_RE =
  /^(quel(?:le|s)?|o[uù]|quand|combien|comment|pourquoi|y\s+a[- ]t[- ]il)\b/i;
/**
 * Verbes / tournures qui confirment une création (y compris fautes fréquentes).
 * « mette / metter / mettre / mets / mise en place ».
 */
const DEMARCHE_ACTION_RE =
  /\b(cr[ée]e[rz]?|ouvrir|lance[rz]?|d[ée]marre[rz]?|ajoute[rz]?|organis[ee][rz]?)\b|\bmett(?:re|er|e)?\s+en\s+place\b|\bmise\s+en\s+place\b|\bnouvelle\s+d[ée]marche\b/i;
/**
 * Lier un document à une Démarche déjà créée.
 * Pas de `\b` avant `à` : en JS, `à` n’est pas un `\w`, donc `\bà` ne matche jamais.
 */
const ADD_TO_DEMARCHE_RE =
  /\b(ajoute[rz]?|mets?|mette[rz]?|lie[rz]?|rattache[rz]?)\b.+\s(?:à|a|dans|sur)\s+(?:la\s+)?d[ée]marche\b|\bd[ée]marche\b.+\b(ajoute[rz]?|mets?|mette[rz]?|lie[rz]?)\b/i;
/**
 * « ce document », « ce doc », fautes (« docuement »), « celui-ci ».
 * `doc\w*` couvre document / doc / docuement.
 */
const CURRENT_DOC_RE =
  /\b(ce|cet|cette|le\s+pr[ée]sent)\s+(doc\w*|fichier|devis|contrat|facture|pi[èe]ce)s?\b|\b(celui[- ]ci|celle[- ]ci)\b/i;

/** La question désigne le document de la page ouverte. */
export function refersToCurrentDocument(question: string): boolean {
  return CURRENT_DOC_RE.test(question.trim());
}

/**
 * Classe une question Demander : action du catalogue ou réponse citée.
 * Heuristique large (sens + fautes courantes) ; déterministe, sans LLM.
 */
export function parseAskIntent(raw: string): AskIntent {
  const question = raw.trim();
  if (!question) return { type: 'answer' };

  if (COMPARE_RE.test(question)) {
    return parseComparer(question);
  }

  if (looksLikeAddToDemarche(question)) {
    return parseAddToDemarche(question);
  }

  if (looksLikeCreateDemarche(question)) {
    return parseDemarche(question);
  }

  return { type: 'answer' };
}

/**
 * Propositions proches quand la question n’est pas une action ferme
 * (ex. « organise mon dossier voiture » → créer une démarche).
 */
export function suggestAskIntents(raw: string): AskIntentSuggestion[] {
  const question = raw.trim();
  if (!question || parseAskIntent(question).type !== 'answer') return [];

  const out: AskIntentSuggestion[] = [];
  const lower = question.toLowerCase();

  if (
    /\b(organis|dossier|suivi|dossier|prépare|prepare|gère|gere)\b/i.test(
      lower,
    ) ||
    /\b(voiture|imp[oô]ts|bail|assurance|mutuelle)\b/i.test(lower)
  ) {
    const name =
      extractNameAfterPour(question) ||
      collapse(
        question
          .replace(
            /\b(organis[ee][rz]?|prépare[rz]?|prepare[rz]?|g[èe]re[rz]?|mon|ma|mes|un|une|le|la|les|dossier|suivi)\b/gi,
            ' ',
          )
          .replace(/[?!.«»"]+/g, ' '),
      ) ||
      'Nouvelle démarche';
    out.push({
      action: 'creer_demarche',
      label: `Créer la démarche « ${name.slice(0, 40)} »`,
      question: `crée une démarche pour ${name}`,
    });
  }

  if (
    /\b(diff[ée]rence|diff[ée]rent|vs\.?|versus|contre|meilleur)\b/i.test(
      lower,
    ) ||
    /\bdeux\s+(devis|contrats|documents)\b/i.test(lower)
  ) {
    out.push({
      action: 'comparer',
      label: 'Comparer deux documents',
      question: contextCompareQuestion(question),
    });
  }

  return out.slice(0, 3);
}

function looksLikeAddToDemarche(question: string): boolean {
  if (!HAS_DEMARCHE.test(question)) return false;
  if (/\b(cr[ée]e[rz]?|nouvelle)\b/i.test(question)) return false;
  return ADD_TO_DEMARCHE_RE.test(question);
}

function looksLikeCreateDemarche(question: string): boolean {
  if (!HAS_DEMARCHE.test(question)) return false;
  if (looksLikeAddToDemarche(question)) return false;
  if (FACTUAL_RE.test(question) && !DEMARCHE_ACTION_RE.test(question)) {
    return false;
  }
  // Toute mention de « démarche » hors question factuelle pure → création.
  // Couvre « mette en place une démarche pour … » même avec faute.
  return true;
}

function parseAddToDemarche(question: string): AskIntentAddToDemarche {
  const usesCurrentDocument = refersToCurrentDocument(question);
  let query = question;
  query = query.replace(ADD_TO_DEMARCHE_RE, ' ');
  query = query.replace(CURRENT_DOC_RE, ' ');
  query = query.replace(HAS_DEMARCHE, ' ');
  query = query.replace(
    /\b(ajoute[rz]?|mets?|mette[rz]?|lie[rz]?|rattache[rz]?|à|a|dans|sur|la|le|les|ce|cet|cette|document|doc\w*|fichier)\b/gi,
    ' ',
  );
  query = query.replace(/[?!.«»"]+/g, ' ');
  query = collapse(query);
  return {
    type: 'ajouter_a_demarche',
    action: 'ajouter_a_demarche',
    usesCurrentDocument,
    demarcheQuery: query.slice(0, 80),
  };
}

function parseComparer(question: string): AskIntentComparer {
  const usesCurrentDocument = refersToCurrentDocument(question);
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
  const usesCurrentDocument = refersToCurrentDocument(question);
  let name = extractNameAfterPour(question) ?? '';
  if (!name) {
    name = question;
    name = name.replace(DEMARCHE_ACTION_RE, ' ');
    name = name.replace(HAS_DEMARCHE, ' ');
    name = name.replace(CURRENT_DOC_RE, ' ');
    name = name.replace(
      /\b(moi|une|un|la|le|les|pour|avec|nomm[ée]e?|appel[ée]e?|en\s+place)\b/gi,
      ' ',
    );
    name = name.replace(/[?!.«»"]+/g, ' ');
    name = collapse(name);
  }
  if (!name) name = 'Nouvelle démarche';
  return {
    type: 'creer_demarche',
    action: 'creer_demarche',
    usesCurrentDocument,
    name: name.slice(0, 80),
  };
}

function extractNameAfterPour(question: string): string | null {
  const named = question.match(
    /\b(?:pour|nomm[ée]e?|appel[ée]e?)\s+["«]?(.+?)["»]?\s*$/i,
  );
  const value = named?.[1]?.trim();
  if (!value) return null;
  return collapse(value.replace(/[?!.«»"]+/g, ' ')) || null;
}

function contextCompareQuestion(question: string): string {
  if (refersToCurrentDocument(question)) {
    return 'compare ce document avec un autre';
  }
  return 'compare deux documents';
}

function collapse(value: string): string {
  return value
    .replace(/[-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAskActionKind(value: string): value is AskActionKind {
  return (
    value === 'comparer' ||
    value === 'creer_demarche' ||
    value === 'ajouter_a_demarche'
  );
}
