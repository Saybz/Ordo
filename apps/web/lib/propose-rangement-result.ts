import type { DocumentARanger } from '@ordo/shared-types';

/** Document éligible au moment du clic « Proposer un dossier ». */
export type ProposeSnapshotItem = {
  id: string;
  title: string;
};

export type ProposeResultProposed = {
  id: string;
  title: string;
  path: string[];
  nouveau: boolean;
};

export type ProposeResultFailed = {
  id: string;
  title: string;
};

export type ProposeRangementResult = {
  proposed: ProposeResultProposed[];
  failed: ProposeResultFailed[];
};

/** Libellé chemin proposé (même convention que `/a-ranger`). */
export function proposalPathLabel(path: string[], nouveau: boolean): string {
  const joined = path.join(' / ');
  return nouveau ? `${joined} · nouveau` : joined;
}

/**
 * Compare le snapshot du rattrapage aux listes actuelles.
 * Ordre = celui du snapshot. Un id ni en échec ni dans À ranger
 * (accepté / déplacé pendant le poll) est ignoré.
 */
export function buildProposeRangementResult(
  snapshot: readonly ProposeSnapshotItem[],
  aRanger: readonly DocumentARanger[],
  stillPendingIds: ReadonlySet<string> | readonly string[],
): ProposeRangementResult {
  const pending =
    stillPendingIds instanceof Set ? stillPendingIds : new Set(stillPendingIds);
  const byId = new Map(aRanger.map((doc) => [doc.id, doc]));

  const proposed: ProposeResultProposed[] = [];
  const failed: ProposeResultFailed[] = [];

  for (const item of snapshot) {
    if (pending.has(item.id)) {
      failed.push({ id: item.id, title: item.title });
      continue;
    }
    const doc = byId.get(item.id);
    if (!doc) continue;
    proposed.push({
      id: doc.id,
      title: doc.title,
      path: doc.rangement.path,
      nouveau: doc.rangement.nouveau,
    });
  }

  return { proposed, failed };
}
