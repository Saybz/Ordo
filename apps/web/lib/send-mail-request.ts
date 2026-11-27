'use client';

import { useEffect } from 'react';
import type { DocumentSummary } from '@ordo/shared-types';

type Handler = (docs: DocumentSummary[]) => void;

let handler: Handler | null = null;

/**
 * Ouvre le dialog Envoyer (monté une fois dans le layout).
 * Évite qu’un clic menu → lien Document démonte le state local avant l’ouverture.
 */
export function requestSendMail(docs: DocumentSummary[]): void {
  if (docs.length === 0) return;
  handler?.(docs);
}

export function useSendMailRequestHandler(onRequest: Handler): void {
  useEffect(() => {
    handler = onRequest;
    return () => {
      if (handler === onRequest) handler = null;
    };
  }, [onRequest]);
}
