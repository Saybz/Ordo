import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { SignaturesModule } from '../signatures/signatures.module';
import { OutilsController } from './outils.controller';
import { OutilsService } from './outils.service';

@Module({
  imports: [AuthModule, DocumentsModule, SignaturesModule],
  controllers: [OutilsController],
  providers: [OutilsService],
})
export class OutilsModule {}
