import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { loadLlmConfig } from '../ask/llm-config';
import { NoticesModule } from '../notices/notices.module';
import { COMPARISON_MODEL } from './comparison.model';
import { CompareProposalDismissStore } from './compare-proposal-dismiss.store';
import { CompareProposalsService } from './compare-proposals.service';
import { ComparisonsController } from './comparisons.controller';
import { ComparisonsService } from './comparisons.service';
import { HttpComparisonModel } from './http-comparison.model';

@Module({
  imports: [AuthModule, NoticesModule],
  controllers: [ComparisonsController],
  providers: [
    {
      provide: COMPARISON_MODEL,
      useFactory: () => {
        const config = loadLlmConfig();
        return config ? new HttpComparisonModel(config) : null;
      },
    },
    ComparisonsService,
    CompareProposalDismissStore,
    CompareProposalsService,
  ],
  exports: [ComparisonsService, CompareProposalsService],
})
export class ComparisonsModule {}
