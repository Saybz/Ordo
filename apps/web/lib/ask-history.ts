import { askQuestionLength } from '@ordo/shared-types';

/** Questions récentes gardées dans le navigateur, pas sur le serveur. */
export const askHistoryLimit = 8;

const STORAGE_KEY = 'ordo.ask.history';

export type AskHistoryStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

const listeners = new Set<() => void>();

function fold(value: string): string {
  return value.trim().toLocaleLowerCase('fr');
}

/** La dernière question en tête, sans doublon, au plus `askHistoryLimit`. */
export function nextAskHistory(history: string[], question: string): string[] {
  const trimmed = question.trim().slice(0, askQuestionLength.max);
  if (trimmed.length < askQuestionLength.min) return history;
  const key = fold(trimmed);
  return [trimmed, ...history.filter((item) => fold(item) !== key)].slice(
    0,
    askHistoryLimit,
  );
}

/** Champ vide : tout l'historique. Sinon les questions qui contiennent la saisie, sauf la saisie elle-même. */
export function historyMatching(history: string[], query: string): string[] {
  const key = fold(query);
  if (!key) return history;
  return history.filter((item) => {
    const folded = fold(item);
    return folded.includes(key) && folded !== key;
  });
}

export function readAskHistory(store: AskHistoryStore): string[] {
  try {
    const parsed = JSON.parse(store.getItem(STORAGE_KEY) ?? '[]') as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .slice(0, askHistoryLimit);
  } catch {
    return [];
  }
}

function write(store: AskHistoryStore, history: string[]): void {
  store.setItem(STORAGE_KEY, JSON.stringify(history));
  listeners.forEach((listener) => listener());
}

export function rememberAskQuestion(
  question: string,
  store: AskHistoryStore,
): string[] {
  const next = nextAskHistory(readAskHistory(store), question);
  write(store, next);
  return next;
}

export function clearAskHistory(store: AskHistoryStore): void {
  write(store, []);
}

export function subscribeAskHistory(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
