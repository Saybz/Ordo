import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  boitePaths,
  type AuthUser,
  type BoiteAutorisation,
  type BoiteBrouillon,
  type BoiteList,
  type BoiteReleve,
  type BoiteSummary,
} from '@ordo/shared-types';
import type { Request, Response } from 'express';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { SESSION_CONFIG, type SessionConfig } from '../sessions/session.tokens';
import { SessionsService } from '../sessions/sessions.service';
import { BOITE_CONFIG, type BoiteSettings } from './boite.tokens';
import { BoitesService } from './boites.service';
import { CreateBrouillonDto } from './dto/create-brouillon.dto';
import { UpdateBoiteDto } from './dto/update-boite.dto';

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
  list(@CurrentUser() user: AuthUser): Promise<BoiteList> {
    assertDemoAllowsWrite(user);
    return this.boites.list(user.id);
  }

  @Get(boitePaths.gmailAutoriser)
  @UseGuards(SessionGuard)
  authorize(@CurrentUser() user: AuthUser): BoiteAutorisation {
    assertDemoAllowsWrite(user);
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

  @Post('boites/:id/relever')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  relever(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<BoiteReleve> {
    assertDemoAllowsWrite(user);
    return this.boites.relever(user.id, id);
  }

  /** Brouillon Gmail + PJ Documents — n’envoie pas. */
  @Post(boitePaths.brouillons(':id'))
  @HttpCode(201)
  @UseGuards(SessionGuard)
  creerBrouillon(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: CreateBrouillonDto,
  ): Promise<BoiteBrouillon> {
    assertDemoAllowsWrite(user);
    return this.boites.creerBrouillon(user.id, id, dto);
  }

  @Patch('boites/:id')
  @UseGuards(SessionGuard)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateBoiteDto,
  ): Promise<BoiteSummary> {
    assertDemoAllowsWrite(user);
    return this.boites.updateFolder(user.id, id, dto);
  }

  @Delete('boites/:id')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  disconnect(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<void> {
    assertDemoAllowsWrite(user);
    return this.boites.disconnect(user.id, id);
  }
}
