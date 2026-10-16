import { Module } from '@nestjs/common';
import { AlertesModule } from './alertes/alertes.module';
import { AskModule } from './ask/ask.module';
import { AuthModule } from './auth/auth.module';
import { CorbeilleModule } from './corbeille/corbeille.module';
import { DemarchesModule } from './demarches/demarches.module';
import { DocumentsModule } from './documents/documents.module';
import { FoldersModule } from './folders/folders.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { SessionsModule } from './sessions/sessions.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    PrismaModule,
    SessionsModule,
    StorageModule,
    AuthModule,
    FoldersModule,
    DocumentsModule,
    DemarchesModule,
    AlertesModule,
    AskModule,
    CorbeilleModule,
    HealthModule,
  ],
})
export class AppModule {}
