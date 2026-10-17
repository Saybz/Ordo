import { Module } from '@nestjs/common';
import { loadLlmConfig } from '../ask/llm-config';
import { NoticesModule } from '../notices/notices.module';
import { HttpRangementModel } from './http-rangement.model';
import { RANGEMENT_MODEL } from './rangement.model';
import { RangementsService } from './rangements.service';

@Module({
  imports: [NoticesModule],
  providers: [
    {
      provide: RANGEMENT_MODEL,
      useFactory: () => {
        const config = loadLlmConfig();
        return config ? new HttpRangementModel(config) : null;
      },
    },
    RangementsService,
  ],
  exports: [RangementsService],
})
export class RangementsModule {}
