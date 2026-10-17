import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  boitePaths,
  type BoiteAutorisation,
  type BoiteReleve,
  type BoiteStatus,
} from '@ordo/shared-types';
import type { Request, Response } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { SESSION_CONFIG, type SessionConfig } from '../sessions/session.tokens';
import { SessionsService } from '../sessions/sessions.service';
import { BOITE_CONFIG, type BoiteSettings } from './boite.tokens';
import { BoitesService } from './boites.service';

type RetourQuery = {
  code?: string;
  state?: string;
  error?: string;
};

@Controller()
export class BoitesController {
  constructor(
    private readonly boites: BoitesService,
    private readonly sessions: SessionsService,
    @Inject(SESSION_CONFIG) private readonly sessionConfig: SessionConfig,
    @Inject(BOITE_CONFIG) private readonly settings: BoiteSettings,
  ) {}

  @Get(boitePaths.root)
  @UseGuards(SessionGuard)
  status(@CurrentUser() user: { id: string }): Promise<BoiteStatus> {
    return this.boites.status(user.id);
  }

  @Get(boitePaths.gmailAutoriser)
  @UseGuards(SessionGuard)
  authorize(@CurrentUser() user: { id: string }): BoiteAutorisation {
    return this.boites.authorize(user.id);
  }

  /** Retour du navigateur depuis Google. Redirige vers le web, sans jeton dans l'URL. */
  @Get(boitePaths.gmailRetour)
  async retour(
    @Req() req: Request,
    @Res() res: Response,
    @Query() query: RetourQuery,
  ): Promise<void> {
    const web = this.settings.config?.webOrigin ?? 'http://localhost:3000';
    const sessionId = req.cookies?.[this.sessionConfig.cookieName] as
      string | undefined;
    const userId = sessionId ? await this.sessions.getUserId(sessionId) : null;
    if (userId && sessionId) await this.sessions.touch(sessionId);
    const result = await this.boites.complete(userId, query);
    const target = result.ok
      ? `${web}/boite?connectee=1`
      : `${web}/boite?erreur=${result.raison}`;
    res.redirect(target);
  }

  @Post(boitePaths.relever)
  @HttpCode(200)
  @UseGuards(SessionGuard)
  relever(@CurrentUser() user: { id: string }): Promise<BoiteReleve> {
    return this.boites.relever(user.id);
  }

  @Delete(boitePaths.root)
  @HttpCode(204)
  @UseGuards(SessionGuard)
  disconnect(@CurrentUser() user: { id: string }): Promise<void> {
    return this.boites.disconnect(user.id);
  }
}
