import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { demoInternalPaths } from '@ordo/shared-types';
import { PurgeSecretGuard } from '../corbeille/purge-secret.guard';
import { DemoSeedService } from './demo-seed.service';

@Controller()
export class DemoController {
  constructor(private readonly seed: DemoSeedService) {}

  @Post(demoInternalPaths.reset)
  @HttpCode(200)
  @UseGuards(PurgeSecretGuard)
  async reset(): Promise<{ ok: true; documentCount: number }> {
    const { documentCount } = await this.seed.resetDemoContent();
    return { ok: true, documentCount };
  }
}
