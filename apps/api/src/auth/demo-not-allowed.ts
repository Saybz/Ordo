import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '@ordo/shared-types';

/** Garde métier : le compte démo n’importe pas et n’utilise pas la Boîte. */
export function assertDemoAllowsWrite(user: AuthUser): void {
  if (user.role === 'demo') {
    throw new ForbiddenException(
      'La démo n’accepte pas d’import ni de connexion Boîte.',
    );
  }
}
