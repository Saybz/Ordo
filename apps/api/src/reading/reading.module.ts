import { Module } from '@nestjs/common';
import { AlertesModule } from '../alertes/alertes.module';
import { loadLlmConfig } from '../ask/llm-config';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { DocumentReadingService } from './document-reading.service';
import { CompositeTextExtractor } from './composite-text.extractor';
import { HttpReadingAlerteModel } from './http-reading-alerte.model';
import { READING_ALERTE_MODEL } from './reading-alerte.model';
import { ReadingAlertesService } from './reading-alertes.service';
import { TEXT_EXTRACTOR } from './text-extractor';

@Module({
  imports: [EmbeddingsModule, AlertesModule],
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
    ReadingAlertesService,
    DocumentReadingService,
  ],
  exports: [DocumentReadingService],
})
export class ReadingModule {}
