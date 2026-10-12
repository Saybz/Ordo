import type { AlertePriority } from '@ordo/shared-types';

export type ParsedReadingAlerte = {
  page: number;
  priority: AlertePriority;
  message: string;
  dueOn: string | null;
};

const LINE = /^(?:page\s+)?(\d+)\s*\|\s*(urgente|a_noter)\s*\|\s*(.+)$/i;
const BARE_PAGE = /^page\s*\|\s*(urgente|a_noter)\s*\|\s*(.+)$/i;
const ILLEGAL = /ill[ée]gal/i;
const STANDARD_CLAUSE =
  /penalite de retard|garantie legale|taux d.interet|conditions generales|mentions legales|droit de retractation|mediateur de la consommation|a compter de la remise/;
const CONCRETE_ACTION =
  /renouvel|envoy|transmett|rendez-vous|fournir|deposer|signer|contact|rappel|joindre|completer|renvoy|declar/;
const MAX_ALERTES = 3;
const MAX_MESSAGE = 500;

/**
 * Lignes `page | urgente | message`. « aucune » remplace par zéro Alerte.
 * Du prose sans ligne valide ne remplace rien : les Alertes ouvertes restent.
 */
export function parseReadingAlertes(
  raw: string,
  knownPages: ReadonlySet<number>,
): { replace: true; alertes: ParsedReadingAlerte[] } | { replace: false } {
  const trimmed = raw.trim();
  if (/^aucune\.?$/i.test(trimmed)) {
    return { replace: true, alertes: [] };
  }

  const alertes: ParsedReadingAlerte[] = [];
  const seen = new Set<string>();
  let matched = false;
  for (const line of trimmed.split('\n')) {
    const text = line.trim();
    const found = LINE.exec(text);
    const bare = found ? null : BARE_PAGE.exec(text);
    if (!found && !(bare && knownPages.size === 1)) continue;
    matched = true;
    const onlyPage = [...knownPages][0];
    const page = found
      ? Number(found[1])
      : onlyPage !== undefined
        ? onlyPage
        : 0;
    const token = (found?.[2] ?? bare?.[1] ?? '').toLowerCase();
    const priority: AlertePriority =
      token === 'urgente' ? 'urgente' : 'a_noter';
    const rawMessage = (found?.[3] ?? bare?.[2] ?? '')
      .trim()
      .replace(/\s+/g, ' ');
    const { dueOn, message: datedMessage } = splitDueOn(priority, rawMessage);
    const message = datedMessage.slice(0, MAX_MESSAGE);
    if (!knownPages.has(page) || message.length === 0) continue;
    if (ILLEGAL.test(message) || isStandardClause(message)) continue;
    if (priority === 'a_noter' && !CONCRETE_ACTION.test(fold(message)))
      continue;
    const key = `${page}|${message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    alertes.push({ page, priority, message, dueOn });
  }

  if (!matched) return { replace: false };
  alertes.sort((a, b) => compareParsed(a, b));
  return { replace: true, alertes: alertes.slice(0, MAX_ALERTES) };
}

const DATED = /^(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$/;

/** `urgente | 2026-11-20 | message`. Une date impossible est ignorée, le message reste. */
export function splitDueOn(
  priority: AlertePriority,
  rawMessage: string,
): { dueOn: string | null; message: string } {
  if (priority !== 'urgente') return { dueOn: null, message: rawMessage };
  const dated = DATED.exec(rawMessage);
  if (!dated) return { dueOn: null, message: rawMessage };
  const message = dated[2].trim();
  if (!dated[1] || message.length === 0 || !isIsoDate(dated[1])) {
    return { dueOn: null, message: message || rawMessage };
  }
  return { dueOn: dated[1], message };
}

export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function compareParsed(a: ParsedReadingAlerte, b: ParsedReadingAlerte): number {
  const byPriority = priorityRank(a.priority) - priorityRank(b.priority);
  if (byPriority !== 0) return byPriority;
  if (a.dueOn && b.dueOn) return a.dueOn.localeCompare(b.dueOn);
  if (a.dueOn) return -1;
  if (b.dueOn) return 1;
  return 0;
}

function priorityRank(priority: AlertePriority): number {
  return priority === 'urgente' ? 0 : 1;
}

function isStandardClause(message: string): boolean {
  return STANDARD_CLAUSE.test(fold(message));
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
