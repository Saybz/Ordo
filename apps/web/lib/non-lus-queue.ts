import { listNonLus } from '@/lib/api/documents';
import { withReturnTo } from '@/lib/nav-return';
import { pickNextNonLuId } from '@/lib/pick-next-non-lu';

export { pickNextNonLuId } from '@/lib/pick-next-non-lu';

/**
 * Chemin du suivant dans Non lus, ou `/non-lus` si la file est vide.
 * Conserve `?from=/non-lus` pour enchaîner.
 */
export async function resolveNextNonLuPath(
  excludeId: string | null,
): Promise<string> {
  try {
    const list = await listNonLus();
    const nextId = pickNextNonLuId(
      list.map((d) => d.id),
      excludeId,
    );
    if (!nextId) return '/non-lus';
    return withReturnTo(`/documents/${nextId}`, '/non-lus');
  } catch {
    return '/non-lus';
  }
}
