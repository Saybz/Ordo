import {
  boitePaths,
  type BoiteAutorisation,
  type BoiteReleve,
  type BoiteStatus,
} from '@ordo/shared-types';
import { apiFetch } from './client';

/** Adresse connectée, ou rien. Jamais le jeton. */
export function getBoite(): Promise<BoiteStatus> {
  return apiFetch<BoiteStatus>(boitePaths.root, { method: 'GET' });
}

/** URL Google. Le navigateur y va ensuite. */
export function autoriserGmail(): Promise<BoiteAutorisation> {
  return apiFetch<BoiteAutorisation>(boitePaths.gmailAutoriser, {
    method: 'GET',
  });
}

/** Relève les pièces jointes en lecture seule. */
export function releverBoite(): Promise<BoiteReleve> {
  return apiFetch<BoiteReleve>(boitePaths.relever, { method: 'POST' });
}

export function deconnecterBoite(): Promise<void> {
  return apiFetch<void>(boitePaths.root, { method: 'DELETE' });
}
