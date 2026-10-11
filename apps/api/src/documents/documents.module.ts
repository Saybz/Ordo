import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ReadingModule } from '../reading/reading.module';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

@Module({
  imports: [AuthModule, ReadingModule],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
