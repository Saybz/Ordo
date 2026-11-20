import { Module } from '@nestjs/common';
import { AlertesModule } from './alertes/alertes.module';
import { AskModule } from './ask/ask.module';
import { AuthModule } from './auth/auth.module';
import { BoitesModule } from './boites/boites.module';
import { CorbeilleModule } from './corbeille/corbeille.module';
import { DemoModule } from './demo/demo.module';
import { DemarchesModule } from './demarches/demarches.module';
import { DocumentsModule } from './documents/documents.module';
import { FoldersModule } from './folders/folders.module';
import { HealthModule } from './health/health.module';
import { OutilsModule } from './outils/outils.module';
import { PrismaModule } from './prisma/prisma.module';
import { SessionsModule } from './sessions/sessions.module';
import { SignaturesModule } from './signatures/signatures.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    PrismaModule,
    SessionsModule,
    StorageModule,
    AuthModule,
    BoitesModule,
    FoldersModule,
    DocumentsModule,
    DemarchesModule,
    AlertesModule,
    AskModule,
    CorbeilleModule,
    DemoModule,
    SignaturesModule,
    OutilsModule,
    HealthModule,
  ],
})
export class AppModule {}
