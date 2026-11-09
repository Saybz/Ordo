import { Module, OnModuleInit } from '@nestjs/common';
import { loadCorbeilleConfig } from '../corbeille/corbeille-config';
import { CORBEILLE_CONFIG } from '../corbeille/corbeille.tokens';
import { PurgeSecretGuard } from '../corbeille/purge-secret.guard';
import { DemoController } from './demo.controller';
import { DemoLlmIpThrottleService } from './demo-llm-ip-throttle.service';
import { DemoLlmQuotaService } from './demo-llm-quota.service';
import { DemoSeedService } from './demo-seed.service';

@Module({
  controllers: [DemoController],
  providers: [
    DemoSeedService,
    DemoLlmQuotaService,
    DemoLlmIpThrottleService,
    PurgeSecretGuard,
    {
      provide: CORBEILLE_CONFIG,
      useFactory: () => loadCorbeilleConfig(),
    },
  ],
  exports: [DemoSeedService, DemoLlmQuotaService, DemoLlmIpThrottleService],
})
export class DemoModule implements OnModuleInit {
  constructor(private readonly seed: DemoSeedService) {}

  async onModuleInit(): Promise<void> {
    if (process.env.ORDO_SEED_ON_BOOT === 'true') {
      await this.seed.ensureAccountsAndDemoContent();
    }
  }
}
