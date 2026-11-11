'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { isLibraryReturnPath, parseReturnTo } from '@/lib/nav-return';
import { SkeletonBone } from '@/components/ui/skeleton';

type FolderCrumb = { id: string; name: string };

type DocumentBreadcrumbProps = {
  folderId: string | null;
  folderTrail: FolderCrumb[];
};

const linkClass = 'hover:text-[var(--text-brand)]';

/**
 * Une ligne : éventuel retour hors biblio, puis toujours l’emplacement
 * (`Documents / …`).
 */
export function DocumentBreadcrumb({
  folderId,
  folderTrail,
}: DocumentBreadcrumbProps) {
  const searchParams = useSearchParams();
  const from = parseReturnTo(searchParams.get('from'));
  const showReturn = Boolean(from && !isLibraryReturnPath(from.href));

  return (
    <>
      {showReturn && from ? (
        <>
          <Link href={from.href} className={linkClass}>
            ← {from.label}
          </Link>
          <span aria-hidden> · </span>
        </>
      ) : null}
      <Link href="/documents" className={linkClass}>
        Documents
      </Link>
      {folderId ? (
        folderTrail.length > 0 ? (
          folderTrail.map((folder) => (
            <span key={folder.id}>
              {' '}
              /{' '}
              <Link href={`/folders/${folder.id}`} className={linkClass}>
                {folder.name}
              </Link>
            </span>
          ))
        ) : (
          <span className="ml-1.5 inline-flex items-center gap-1.5" aria-hidden>
            <span>/</span>
            <SkeletonBone className="h-3.5 w-20 rounded" />
          </span>
        )
      ) : null}
    </>
  );
}
