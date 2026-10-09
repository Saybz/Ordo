import { Module } from '@nestjs/common';
import { loadCorbeilleConfig } from './corbeille-config';
import { CorbeilleController } from './corbeille.controller';
import { CORBEILLE_CONFIG } from './corbeille.tokens';
import { CorbeillePurgeService } from './corbeille-purge.service';
import { PurgeSecretGuard } from './purge-secret.guard';

@Module({
  controllers: [CorbeilleController],
  providers: [
    {
      provide: CORBEILLE_CONFIG,
      useFactory: () => loadCorbeilleConfig(),
    },
    CorbeillePurgeService,
    PurgeSecretGuard,
  ],
})
export class CorbeilleModule {}
