import { Module } from '@nestjs/common';
import { DocumentReadingService } from './document-reading.service';
import { CompositeTextExtractor } from './composite-text.extractor';
import { TEXT_EXTRACTOR } from './text-extractor';

@Module({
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
