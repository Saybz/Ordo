import Link from 'next/link';
import type { DocumentSearchPage } from '@ordo/shared-types';
import { documentPageHref } from '@/lib/document-preview';

/** Pages où la recherche a trouvé le texte, avec l'extrait renvoyé par l'API. */
export function SearchExcerpts({
  documentId,
  pages,
}: {
  documentId: string;
  pages: DocumentSearchPage[];
}) {
  if (pages.length === 0) return null;
  return (
    <ul className="space-y-1 border-t border-[var(--border-default)] pt-2 text-xs text-[var(--text-secondary)]">
      {pages.map((p) => (
        <li key={p.page} className="flex gap-2">
          <Link
            href={documentPageHref(documentId, p.page)}
            className="shrink-0 font-medium text-[var(--text-tertiary)] hover:text-[var(--text-brand)]"
          >
            Page {p.page}
          </Link>
          <span className="line-clamp-2">« {p.excerpt} »</span>
        </li>
      ))}
    </ul>
  );
}
