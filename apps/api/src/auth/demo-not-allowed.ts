import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '@ordo/shared-types';

/**
 * Garde métier : la démo reste lecture + vitrine (Ask / Comparer / ouvrir / ranger).
 * Pas d’import, Boîte, ni mutation structurelle (déplacer, supprimer, dossiers…).
 */
export function assertDemoAllowsWrite(user: AuthUser): void {
  if (user.role === 'demo') {
    throw new ForbiddenException(
      'La démo est en lecture et vitrine seulement (pas de modification de la bibliothèque).',
    );
  }
}
