import { Module } from '@nestjs/common';
import { loadLlmConfig } from '../ask/llm-config';
import { NoticesModule } from '../notices/notices.module';
import { COMPARISON_MODEL } from './comparison.model';
import { ComparisonsService } from './comparisons.service';
import { HttpComparisonModel } from './http-comparison.model';

@Module({
  imports: [NoticesModule],
  providers: [
    {
      provide: COMPARISON_MODEL,
      useFactory: () => {
        const config = loadLlmConfig();
        return config ? new HttpComparisonModel(config) : null;
      },
    },
    ComparisonsService,
  ],
  exports: [ComparisonsService],
})
export class ComparisonsModule {}
