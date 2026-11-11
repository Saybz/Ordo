/**
 * Heuristique : Démarche en cours proche d’une Notice / d’un titre.
 * Pas d’appel modèle.
 */

export type DemarcheMatchInput = {
  title: string;
  noticeType: string | null;
  noticeSummary: string | null;
};

export type DemarcheCandidate = {
  id: string;
  name: string;
};

export type DemarcheMatch = {
  id: string;
  name: string;
  reason: string;
  score: number;
};

const MIN_SCORE = 22;

function normalize(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(raw: string): Set<string> {
  return new Set(
    normalize(raw)
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 3),
  );
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter += 1;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** Meilleures Démarches (score décroissant), hors déjà liées. */
export function matchDemarches(
  input: DemarcheMatchInput,
  demarches: readonly DemarcheCandidate[],
  options?: { excludeIds?: ReadonlySet<string>; limit?: number },
): DemarcheMatch[] {
  const exclude = options?.excludeIds ?? new Set<string>();
  const limit = options?.limit ?? 3;
  const query = tokens(
    [input.title, input.noticeType ?? '', input.noticeSummary ?? ''].join(' '),
  );
  const typeKey = input.noticeType ? normalize(input.noticeType) : '';

  const scored: DemarcheMatch[] = [];
  for (const demarche of demarches) {
    if (exclude.has(demarche.id)) continue;
    const nameTok = tokens(demarche.name);
    const nameKey = normalize(demarche.name);
    let score = jaccard(query, nameTok) * 50;
    const reasons: string[] = [];

    if (typeKey && (nameKey.includes(typeKey) || typeKey.includes(nameKey))) {
      score += 28;
      reasons.push(`type « ${input.noticeType} »`);
    }

    const titleKey = normalize(input.title);
    if (
      titleKey.length >= 4 &&
      (nameKey.includes(titleKey) || titleKey.includes(nameKey))
    ) {
      score += 24;
      reasons.push('titre proche');
    }

    if (score < MIN_SCORE) continue;
    scored.push({
      id: demarche.id,
      name: demarche.name,
      score,
      reason: reasons[0]
        ? `Proche : ${reasons[0]}`
        : `Proche de « ${demarche.name} »`,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
