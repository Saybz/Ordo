import type { DocumentNotice, DocumentRangement } from '@ordo/shared-types';

/** Ce que la fenêtre dit des dossiers qui n'existent pas encore. */
export function creationHint(rangement: DocumentRangement): string | null {
  const createdCount = Math.min(
    Math.max(rangement.aCreer, 0),
    rangement.path.length,
  );
  if (createdCount === 0) return null;

  const kept = rangement.path.slice(0, rangement.path.length - createdCount);
  const created = rangement.path.slice(rangement.path.length - createdCount);
  if (kept.length === 0) {
    return created.length > 1
      ? 'Ces dossiers seront créés.'
      : 'Ce dossier sera créé.';
  }

  const place = kept.join(' / ');
  const next = created.join(' / ');
  return created.length > 1
    ? `${place} existe déjà. ${next} seront créés.`
    : `${place} existe déjà. ${next} sera créé.`;
}

/** Type et première phrase de la Notice, pour juger le dossier proposé. */
export function noticeReason(
  notice: DocumentNotice | null | undefined,
): string | null {
  if (!notice) return null;
  const summary = notice.summary?.trim();
  if (!summary) return notice.type;
  const sentence = summary.match(/^[\s\S]*?[.!?]/)?.[0]?.trim() ?? summary;
  return `${notice.type}. ${sentence}`;
}
