import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { DocumentReadingService } from './document-reading.service';
import { CompositeTextExtractor } from './composite-text.extractor';
import { TEXT_EXTRACTOR } from './text-extractor';

@Module({
  imports: [EmbeddingsModule],
  providers: [
    {
      provide: TEXT_EXTRACTOR,
      useClass: CompositeTextExtractor,
    },
    DocumentReadingService,
  ],
  exports: [DocumentReadingService],
})
export class ReadingModule {}
