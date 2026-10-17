import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DocumentsModule } from '../documents/documents.module';
import { loadBoiteConfig } from './boite-config';
import { BOITE_CONFIG, type BoiteSettings } from './boite.tokens';
import { BoitesController } from './boites.controller';
import { BoitesService } from './boites.service';
import { GmailOAuth } from './gmail-oauth';

@Module({
  imports: [AuthModule, DocumentsModule],
  controllers: [BoitesController],
  providers: [
    {
      provide: BOITE_CONFIG,
      useFactory: (): BoiteSettings => ({ config: loadBoiteConfig() }),
    },
    GmailOAuth,
    BoitesService,
  ],
})
export class BoitesModule {}
