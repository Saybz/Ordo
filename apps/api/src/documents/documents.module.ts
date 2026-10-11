import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ReadingModule } from '../reading/reading.module';
import { DocumentSearchService } from './document-search.service';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [AuthModule, ReadingModule],
  controllers: [DocumentsController],
  providers: [DocumentsService, DocumentSearchService],
})
export class DocumentsModule {}
