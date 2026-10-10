import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  corbeillePaths,
  type AuthUser,
  type CorbeilleItem,
  type CorbeillePurgeResponse,
  type DocumentSummary,
} from '@ordo/shared-types';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { CorbeillePurgeService } from './corbeille-purge.service';
import { CorbeilleService } from './corbeille.service';
import { PurgeSecretGuard } from './purge-secret.guard';

@Controller()
export class CorbeilleController {
  constructor(
    private readonly corbeille: CorbeilleService,
    private readonly purge: CorbeillePurgeService,
  ) {}

  @Get(corbeillePaths.root)
  @UseGuards(SessionGuard)
  list(@CurrentUser() user: AuthUser): Promise<CorbeilleItem[]> {
    return this.corbeille.list(user.id);
  }

  @Post(`${corbeillePaths.root}/:id/restore`)
  @HttpCode(200)
  @UseGuards(SessionGuard)
  restore(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentSummary> {
    return this.corbeille.restore(user.id, id);
  }

  @Post(corbeillePaths.purge)
  @HttpCode(200)
  @UseGuards(PurgeSecretGuard)
  runPurge(): Promise<CorbeillePurgeResponse> {
    return this.purge.purgeExpired();
  }
}
