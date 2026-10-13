import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { NoticesModule } from '../notices/notices.module';
import { ReadingModule } from '../reading/reading.module';
import { DocumentSearchService } from './document-search.service';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [AuthModule, ReadingModule, EmbeddingsModule, NoticesModule],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentSearchService],
})
export class DocumentsModule {}
