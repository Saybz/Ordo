import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@ordo/shared-types';
import type { RequestWithUser } from './session.guard';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const req = context.switchToHttp().getRequest<RequestWithUser>();
    if (!req.user) {
      throw new Error('CurrentUser used without SessionGuard');
    }
    return req.user;
  },
);
