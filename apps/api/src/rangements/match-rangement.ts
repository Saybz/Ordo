/**
 * Heuristiques déterministes pour proposer un Rangement.
 * Préfère les Folders existants ; le LLM n'est qu'un secours.
 */

import { folderKey } from './folder-paths';

export type RangementNoticeLike = {
  type: string;
  summary: string | null;
  facts: Array<{ label: string; value: string }>;
};

export type RangementMatch = {
  path: string[];
  reason: string;
  /** true si au moins un niveau n'existe pas encore dans folderPaths. */
  createsNew: boolean;
};

const ISSUER_LABELS = [
  'emetteur',
  'émetteur',
  'assureur',
  'organisme',
  'fournisseur',
  'vendeur',
  'compagnie',
  'banque',
  'employeur',
];

/** Type Notice → nom de dossier générique. */
const TYPE_TO_FOLDER: Array<{ match: RegExp; folder: string }> = [
  {
    match: /bail|avenant|quittance|etat.?des.?lieux|loyer/i,
    folder: 'Logement',
  },
  {
    match: /impot|impôts|dgfip|fiscal|taxe.?fonciere|avis.?d.?imposition/i,
    folder: 'Impôts',
  },
  {
    match: /edf|engie|enedis|electric|gaz|energie|énergie/i,
    folder: 'Énergie',
  },
  {
    match: /sante|santé|mutuelle|ordonnance|analyse|hopital|hôpital|ameli/i,
    folder: 'Santé',
  },
  {
    match: /banque|rib|releve|relevé|credit.?mutuel|bourse/i,
    folder: 'Banque',
  },
  {
    match: /paie|bulletin|employeur|travail|salaire|attestation.?employeur/i,
    folder: 'Travail',
  },
  {
    match: /assurance|contrat.?assur|sinistre|franchise/i,
    folder: 'Assurances',
  },
  {
    match: /vehicule|véhicule|carte.?grise|permis|controle.?technique/i,
    folder: 'Véhicule',
  },
  {
    match: /caf|famille|allocation|ecole|école|creche|crèche/i,
    folder: 'Famille',
  },
  { match: /facture|devis|contrat|attestation|avis|courrier/i, folder: '' }, // générique : ne force pas
];

const MIN_EXISTING_SCORE = 28;

export function normalizeRangementKey(raw: string): string {
  return folderKey(raw);
}

export function issuerOf(facts: RangementNoticeLike['facts']): string | null {
  for (const fact of facts) {
    const label = normalizeRangementKey(fact.label);
    if (ISSUER_LABELS.some((k) => label === k || label.includes(k))) {
      const v = fact.value.trim();
      return v.length > 0 ? v : null;
    }
  }
  return null;
}

export function yearOf(
  notice: RangementNoticeLike,
  title: string,
): string | null {
  const blob = [
    title,
    notice.summary ?? '',
    ...notice.facts.map((f) => `${f.label} ${f.value}`),
  ].join(' ');
  const years = [...blob.matchAll(/\b(20\d{2})\b/g)]
    .map((m) => m[1])
    .filter((y): y is string => Boolean(y));
  if (years.length === 0) return null;
  // Préfère l'année la plus fréquente, sinon la plus récente.
  const counts = new Map<string, number>();
  for (const y of years) counts.set(y, (counts.get(y) ?? 0) + 1);
  const top = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || b[0].localeCompare(a[0]),
  )[0];
  return top ? top[0] : null;
}

export function suggestedFamily(
  notice: RangementNoticeLike,
  title: string,
): string | null {
  const hay = `${notice.type} ${title} ${notice.summary ?? ''} ${notice.facts
    .map((f) => f.value)
    .join(' ')}`;
  for (const rule of TYPE_TO_FOLDER) {
    if (!rule.folder) continue;
    if (rule.match.test(hay) || rule.match.test(notice.type)) {
      return rule.folder;
    }
  }
  // Type Notice seul
  const t = normalizeRangementKey(notice.type);
  if (t.includes('bail') || t.includes('quittance')) return 'Logement';
  if (t.includes('facture') && /edf|engie|electric|gaz/i.test(hay))
    return 'Énergie';
  if (t.includes('avis') && /impot|fiscal|dgfip/i.test(hay)) return 'Impôts';
  return null;
}

function tokens(raw: string): Set<string> {
  return new Set(
    normalizeRangementKey(raw)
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

function pathSegments(pathStr: string): string[] {
  return pathStr
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/** Clé pour bloquer une proposition écartée (type + chemin). */
export function rangementDismissKey(
  type: string,
  path: readonly string[],
): string {
  return `${normalizeRangementKey(type)}|${path.map(normalizeRangementKey).join('/')}`;
}

export function isRangementBlocked(
  blocked: ReadonlySet<string> | undefined,
  type: string,
  path: readonly string[],
): boolean {
  if (!blocked || blocked.size === 0 || path.length === 0) return false;
  if (blocked.has(rangementDismissKey(type, path))) return true;
  const root = path[0];
  if (!root) return false;
  // Écarter « Impôts / 2025 » bloque aussi d'autres chemins sous Impôts pour ce type.
  return blocked.has(rangementDismissKey(type, [root]));
}

/**
 * Meilleur chemin **déjà listé** (existant) pour cette Notice.
 * `null` si rien n'est assez net — le LLM pourra tenter.
 */
export function matchExistingRangement(input: {
  title: string;
  notice: RangementNoticeLike;
  folderPaths: readonly string[];
  blocked?: ReadonlySet<string>;
}): RangementMatch | null {
  const { title, notice, folderPaths, blocked } = input;
  if (folderPaths.length === 0) return null;

  const family = suggestedFamily(notice, title);
  const issuer = issuerOf(notice.facts);
  const year = yearOf(notice, title);
  const query = tokens(
    [notice.type, title, notice.summary ?? '', family ?? '', issuer ?? ''].join(
      ' ',
    ),
  );

  let best: { path: string[]; score: number; reason: string } | null = null;

  for (const pathStr of folderPaths) {
    const path = pathSegments(pathStr);
    if (path.length === 0 || path.length > 3) continue;
    if (isRangementBlocked(blocked, notice.type, path)) continue;

    let score = 0;
    const reasons: string[] = [];
    const pathTok = tokens(path.join(' '));
    const overlap = jaccard(query, pathTok);
    score += overlap * 40;

    const rootKey = normalizeRangementKey(path[0] ?? '');
    if (family && rootKey === normalizeRangementKey(family)) {
      score += 32;
      reasons.push(`type « ${notice.type} » → ${path[0]}`);
    }

    if (issuer) {
      const issuerKey = normalizeRangementKey(issuer);
      if (
        path.some(
          (seg) =>
            normalizeRangementKey(seg).includes(issuerKey) ||
            issuerKey.includes(normalizeRangementKey(seg)),
        )
      ) {
        score += 26;
        reasons.push(`émetteur ${issuer}`);
      }
    }

    if (year && path.some((seg) => seg === year)) {
      score += 14;
      reasons.push(`année ${year}`);
    }

    // Préfère les chemins courts déjà peuplés.
    score += Math.max(0, 6 - path.length * 2);

    if (score < MIN_EXISTING_SCORE) continue;
    if (!best || score > best.score) {
      best = {
        path,
        score,
        reason: reasons[0]
          ? `Dossier existant : ${reasons[0]}`
          : `Dossier existant proche de « ${notice.type} »`,
      };
    }
  }

  if (!best) return null;
  return { path: best.path, reason: best.reason, createsNew: false };
}

/**
 * Recolle une proposition sur l'arbre : réutilise les noms existants,
 * limite les créations (1 niveau neuf max sous un parent existant, ou 1 seul dossier neuf).
 */
export function snapRangementPath(
  proposed: readonly string[],
  folderPaths: readonly string[],
  options: {
    notice: RangementNoticeLike;
    title: string;
    blocked?: ReadonlySet<string>;
  },
): RangementMatch | null {
  if (proposed.length === 0 || proposed.length > 3) return null;
  if (isRangementBlocked(options.blocked, options.notice.type, proposed)) {
    return null;
  }

  // Snap segment names to existing casing when a prefix matches.
  const snapped: string[] = [];
  let prefixKey = '';
  for (let i = 0; i < proposed.length; i += 1) {
    const seg = proposed[i]?.trim();
    if (!seg) return null;
    const tryKey = prefixKey
      ? `${prefixKey}/${normalizeRangementKey(seg)}`
      : normalizeRangementKey(seg);
    const hit = folderPaths.find(
      (p) => pathSegments(p).map(normalizeRangementKey).join('/') === tryKey,
    );
    if (hit) {
      const names = pathSegments(hit);
      const name = names[i];
      if (!name) return null;
      snapped.push(name);
      prefixKey = tryKey;
    } else {
      // Cherche un enfant existant sous le préfixe avec le même key
      const parentKey = prefixKey;
      const child = folderPaths
        .map(pathSegments)
        .find(
          (parts) =>
            parts.length === snapped.length + 1 &&
            parts
              .slice(0, snapped.length)
              .map(normalizeRangementKey)
              .join('/') === parentKey &&
            normalizeRangementKey(parts.at(-1) ?? '') ===
              normalizeRangementKey(seg),
        );
      if (child) {
        const leaf = child.at(-1);
        if (!leaf) return null;
        snapped.push(leaf);
        prefixKey = tryKey;
      } else {
        snapped.push(seg);
        // reste = à créer
        const rest = [seg, ...proposed.slice(i + 1).map((s) => s.trim())];
        return finalizeNewPath(
          snapped.slice(0, -1),
          rest,
          folderPaths,
          options,
        );
      }
    }
  }

  return {
    path: snapped,
    reason: `Dossier existant « ${snapped.join(' / ')} »`,
    createsNew: false,
  };
}

function finalizeNewPath(
  existingPrefix: string[],
  toCreate: string[],
  folderPaths: readonly string[],
  options: {
    notice: RangementNoticeLike;
    title: string;
    blocked?: ReadonlySet<string>;
  },
): RangementMatch | null {
  const issuer = issuerOf(options.notice.facts);
  const year = yearOf(options.notice, options.title);
  const family = suggestedFamily(options.notice, options.title);

  // Sous un parent existant : au plus un niveau neuf, et seulement année ou émetteur déjà vu ailleurs.
  if (existingPrefix.length > 0) {
    const allowed = toCreate.filter((seg) => {
      const k = normalizeRangementKey(seg);
      if (year && seg === year) return true;
      if (
        issuer &&
        (k === normalizeRangementKey(issuer) ||
          normalizeRangementKey(issuer).includes(k))
      ) {
        // Émetteur en sous-dossier seulement si le pattern Parent / Issuer existe déjà quelque part
        // ou Parent / autre émetteur.
        const root = existingPrefix[0];
        if (!root) return false;
        return folderPaths.some((p) => {
          const parts = pathSegments(p);
          return (
            parts.length === 2 &&
            normalizeRangementKey(parts[0] ?? '') ===
              normalizeRangementKey(root)
          );
        });
      }
      return false;
    });
    const next = allowed.slice(0, 1);
    const path = [...existingPrefix, ...next];
    if (isRangementBlocked(options.blocked, options.notice.type, path)) {
      return existingOnly(existingPrefix, options);
    }
    if (next.length === 0) {
      return existingOnly(existingPrefix, options);
    }
    return {
      path,
      reason: `Sous « ${existingPrefix.join(' / ')} » (${next[0]})`,
      createsNew: true,
    };
  }

  // Rien d'existant : un seul dossier générique (famille), pas une arborescence inventée.
  const root =
    (family &&
    toCreate[0] &&
    normalizeRangementKey(toCreate[0]) === normalizeRangementKey(family)
      ? toCreate[0]
      : null) ??
    family ??
    toCreate[0] ??
    null;
  if (!root) return null;
  const path = [root];
  if (isRangementBlocked(options.blocked, options.notice.type, path)) {
    return null;
  }
  return {
    path,
    reason: `Nouveau dossier « ${root} »`,
    createsNew: true,
  };
}

function existingOnly(
  path: string[],
  options: { notice: RangementNoticeLike; blocked?: ReadonlySet<string> },
): RangementMatch | null {
  if (path.length === 0) return null;
  if (isRangementBlocked(options.blocked, options.notice.type, path)) {
    return null;
  }
  return {
    path,
    reason: `Dossier existant « ${path.join(' / ')} »`,
    createsNew: false,
  };
}

/**
 * Si le LLM propose trop de neuf, retombe sur le meilleur existant ou un dossier famille.
 */
export function preferExistingRangement(
  proposed: RangementMatch,
  folderPaths: readonly string[],
  input: {
    title: string;
    notice: RangementNoticeLike;
    blocked?: ReadonlySet<string>;
  },
): RangementMatch {
  if (!proposed.createsNew) return proposed;
  const existing = matchExistingRangement({
    title: input.title,
    notice: input.notice,
    folderPaths,
    blocked: input.blocked,
  });
  // Création d'un seul niveau racine : ok si pas d'existant solide.
  if (proposed.path.length === 1 && !existing) return proposed;
  // Création sous parent : ok (déjà limité à 1).
  if (proposed.path.length === 2 && proposed.createsNew) {
    const parentKey = normalizeRangementKey(proposed.path[0] ?? '');
    const parentExists = folderPaths.some(
      (p) => normalizeRangementKey(pathSegments(p)[0] ?? '') === parentKey,
    );
    if (parentExists) return proposed;
  }
  if (existing && existing.path.length > 0) return existing;
  return proposed;
}
