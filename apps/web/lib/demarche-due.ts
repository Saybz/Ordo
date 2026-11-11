/** Urgence visuelle d'une date limite de Démarche. */
export type DemarcheDueUrgency = 'overdue' | 'soon';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Jour calendaire UTC de `now`, en ms depuis l'epoch. */
function utcDayStart(now: Date): number {
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

/** Parse `AAAA-MM-JJ` en début de jour UTC. */
function parseDueOn(dueOn: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueOn);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

/**
 * Jours restants jusqu'à la date limite (négatif = dépassée).
 * Compte en jours calendaires UTC, comme `dueOn` côté API.
 */
export function daysUntilDue(
  dueOn: string,
  now: Date = new Date(),
): number | null {
  const due = parseDueOn(dueOn);
  if (due === null) return null;
  return Math.round((due - utcDayStart(now)) / MS_PER_DAY);
}

/** Point rouge si dépassée, orange à 7 jours ou moins. */
export function demarcheDueUrgency(
  dueOn: string | null,
  now: Date = new Date(),
): DemarcheDueUrgency | null {
  if (!dueOn) return null;
  const days = daysUntilDue(dueOn, now);
  if (days === null) return null;
  if (days < 0) return 'overdue';
  if (days <= 7) return 'soon';
  return null;
}

/** Survol et lecteur d'écran du point. */
export function demarcheDueDotLabel(
  dueOn: string | null,
  now: Date = new Date(),
): string | null {
  if (!dueOn) return null;
  const days = daysUntilDue(dueOn, now);
  if (days === null) return null;
  if (days < 0) return 'Date limite dépassée';
  if (days === 0) return "Date limite aujourd'hui";
  if (days === 1) return 'Date limite demain';
  return `Date limite dans ${days} jours`;
}

/** Libellé sous le nom sur la page Démarche. */
export function demarcheDuePageLabel(
  dueOn: string | null,
  now: Date = new Date(),
): string | null {
  if (!dueOn) return null;
  const days = daysUntilDue(dueOn, now);
  if (days === null) return null;
  if (days < 0) {
    const ago = -days;
    return ago === 1
      ? 'dépassée depuis 1 jour'
      : `dépassée depuis ${ago} jours`;
  }
  if (days === 0) return "aujourd'hui";
  if (days === 1) return 'demain';
  return `dans ${days} jours`;
}

/**
 * Libellé court pour la liste `/demarches` (évite la troncature).
 * Ex. `Dépassée · 3 j`, `Dans 25 j`, `Sans date`.
 */
export function demarcheDueListLabel(
  dueOn: string | null,
  now: Date = new Date(),
): string {
  if (!dueOn) return 'Sans date';
  const days = daysUntilDue(dueOn, now);
  if (days === null) return 'Sans date';
  if (days < 0) {
    const ago = -days;
    return ago === 1 ? 'Retard · 1 j' : `Retard · ${ago} j`;
  }
  if (days === 0) return 'Aujourd’hui';
  if (days === 1) return 'Demain';
  return `Dans ${days} j`;
}

/** Urgence la plus grave parmi des dates (rail tablette). */
export function demarcheListUrgency(
  dueOns: Array<string | null>,
  now: Date = new Date(),
): DemarcheDueUrgency | null {
  let soon = false;
  for (const dueOn of dueOns) {
    const u = demarcheDueUrgency(dueOn, now);
    if (u === 'overdue') return 'overdue';
    if (u === 'soon') soon = true;
  }
  return soon ? 'soon' : null;
}
