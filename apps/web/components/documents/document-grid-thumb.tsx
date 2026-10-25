'use client';

import { useState } from 'react';
import { File as FileIcon } from 'lucide-react';
import { documentPaths } from '@ordo/shared-types';
import { resolveDocumentFileUrl } from '@/lib/api/documents';

type DocumentGridThumbProps = {
  documentId: string;
  title: string;
  /** Invalide le cache HTTP navigateur si le Document change. */
  updatedAt?: string;
};

/**
 * Miniature grille : JPEG servi par l’API (`/documents/:id/apercu`).
 * Pas de pdf.js ni d’octets MinIO côté web.
 */
export function DocumentGridThumb({
  documentId,
  title,
  updatedAt,
}: DocumentGridThumbProps) {
  const [failed, setFailed] = useState(false);
  const path = documentPaths.apercu(documentId);
  const url = resolveDocumentFileUrl(
    updatedAt
      ? `${path}?v=${encodeURIComponent(updatedAt)}`
      : path,
  );

  if (failed) {
    return (
      <span
        aria-hidden
        className="flex h-full w-full items-center justify-center bg-[var(--background-elevated)]"
      >
        <FileIcon
          size={28}
          strokeWidth={1.25}
          className="text-[var(--icon-brand)]"
        />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- octets session, pas CDN
    <img
      src={url}
      alt=""
      title={title}
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover object-top"
      onError={() => setFailed(true)}
    />
  );
}
