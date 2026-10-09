import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  corbeillePaths,
  type CorbeillePurgeResponse,
} from '@ordo/shared-types';
import { CorbeillePurgeService } from './corbeille-purge.service';
import { PurgeSecretGuard } from './purge-secret.guard';

@Controller()
export class CorbeilleController {
  constructor(private readonly purge: CorbeillePurgeService) {}

  @Post(corbeillePaths.purge)
  @HttpCode(200)
  @UseGuards(PurgeSecretGuard)
  runPurge(): Promise<CorbeillePurgeResponse> {
    return this.purge.purgeExpired();
  }
}
