import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ComparisonsModule } from '../comparisons/comparisons.module';
import { DemarchesModule } from '../demarches/demarches.module';
import { DemoModule } from '../demo/demo.module';
import { DoublonsModule } from '../doublons/doublons.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { NoticesModule } from '../notices/notices.module';
import { RangementsModule } from '../rangements/rangements.module';
import { ReadingModule } from '../reading/reading.module';
import { DocumentSearchService } from './document-search.service';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [
    AuthModule,
    ReadingModule,
    EmbeddingsModule,
    NoticesModule,
    RangementsModule,
    DemarchesModule,
    DoublonsModule,
    ComparisonsModule,
    DemoModule,
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentSearchService],
  exports: [DocumentsService, DocumentSearchService],
})
export class DocumentsModule {}
