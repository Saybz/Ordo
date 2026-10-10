import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { loadCorbeilleConfig } from './corbeille-config';
import { CorbeilleController } from './corbeille.controller';
import { CORBEILLE_CONFIG } from './corbeille.tokens';
import { CorbeillePurgeService } from './corbeille-purge.service';
import { CorbeilleService } from './corbeille.service';
import { PurgeSecretGuard } from './purge-secret.guard';

@Module({
  imports: [AuthModule],
  controllers: [CorbeilleController],
  providers: [
    {
      provide: CORBEILLE_CONFIG,
      useFactory: () => loadCorbeilleConfig(),
    },
    CorbeillePurgeService,
    CorbeilleService,
    PurgeSecretGuard,
  ],
})
export class CorbeilleModule {}
