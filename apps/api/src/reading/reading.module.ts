import { Module } from '@nestjs/common';
import { AlertesModule } from '../alertes/alertes.module';
import { loadLlmConfig } from '../ask/llm-config';
import { DoublonsModule } from '../doublons/doublons.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { NoticesModule } from '../notices/notices.module';
import { RangementsModule } from '../rangements/rangements.module';
import { DocumentReadingService } from './document-reading.service';
import { CompositeTextExtractor } from './composite-text.extractor';
import { HttpReadingAlerteModel } from './http-reading-alerte.model';
import { HttpReadingNoticeModel } from './http-reading-notice.model';
import { READING_ALERTE_MODEL } from './reading-alerte.model';
import { READING_NOTICE_MODEL } from './reading-notice.model';
import { ReadingAlertesService } from './reading-alertes.service';
import { ReadingNoticesService } from './reading-notices.service';
import { TEXT_EXTRACTOR } from './text-extractor';

@Module({
  imports: [
    EmbeddingsModule,
    AlertesModule,
    NoticesModule,
    RangementsModule,
    DoublonsModule,
  ],
  providers: [
    {
      provide: TEXT_EXTRACTOR,
      useClass: CompositeTextExtractor,
    },
    {
      provide: READING_ALERTE_MODEL,
      useFactory: () => {
        const config = loadLlmConfig();
        return config ? new HttpReadingAlerteModel(config) : null;
      },
    },
    {
      provide: READING_NOTICE_MODEL,
      useFactory: () => {
        const config = loadLlmConfig();
        return config ? new HttpReadingNoticeModel(config) : null;
      },
    },
    ReadingAlertesService,
    ReadingNoticesService,
    DocumentReadingService,
  ],
  exports: [DocumentReadingService, ReadingNoticesService],
})
export class ReadingModule {}
