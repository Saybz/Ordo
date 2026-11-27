import {
  boitePaths,
  type BoiteAutorisation,
  type BoiteBrouillon,
  type BoiteList,
  type BoiteReleve,
  type BoiteSummary,
  type CreateBoiteBrouillonRequest,
  type UpdateBoiteRequest,
} from '@ordo/shared-types';
import { apiFetch } from './client';

/** Liste des Boîtes. Jamais le jeton. */
export function listBoites(): Promise<BoiteList> {
  return apiFetch<BoiteList>(boitePaths.root, { method: 'GET' });
}

/** URL Google. Le navigateur y va ensuite. */
export function autoriserGmail(): Promise<BoiteAutorisation> {
  return apiFetch<BoiteAutorisation>(boitePaths.gmailAutoriser, {
    method: 'GET',
  });
}

/** Relève les pièces jointes d'une Boîte (lecture seule). */
export function releverBoite(boiteId: string): Promise<BoiteReleve> {
  return apiFetch<BoiteReleve>(boitePaths.relever(boiteId), {
    method: 'POST',
  });
}

/** Crée un brouillon Gmail avec Documents en PJ — n’envoie pas. */
export function creerBrouillonBoite(
  boiteId: string,
  body: CreateBoiteBrouillonRequest,
): Promise<BoiteBrouillon> {
  return apiFetch<BoiteBrouillon>(boitePaths.brouillons(boiteId), {
    method: 'POST',
    body,
  });
}

/** Lie ou détache le Folder cible (`null` = racine). */
export function updateBoiteFolder(
  boiteId: string,
  body: UpdateBoiteRequest,
): Promise<BoiteSummary> {
  return apiFetch<BoiteSummary>(boitePaths.byId(boiteId), {
    method: 'PATCH',
    body,
  });
}

export function deconnecterBoite(boiteId: string): Promise<void> {
  return apiFetch<void>(boitePaths.byId(boiteId), { method: 'DELETE' });
}
