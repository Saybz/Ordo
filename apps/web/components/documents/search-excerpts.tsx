import type { DocumentSearchPage } from '@ordo/shared-types';

/** Pages où la recherche a trouvé le texte, avec l'extrait renvoyé par l'API. */
export function SearchExcerpts({ pages }: { pages: DocumentSearchPage[] }) {
  if (pages.length === 0) return null;
  return (
    <ul className="space-y-1 border-t border-[var(--border-default)] pt-2 text-xs text-[var(--text-secondary)]">
      {pages.map((p) => (
        <li key={p.page} className="flex gap-2">
          <span className="shrink-0 font-medium text-[var(--text-tertiary)]">
            Page {p.page}
          </span>
          <span className="line-clamp-2">« {p.excerpt} »</span>
        </li>
      ))}
    </ul>
  );
}
