import { Module } from '@nestjs/common';
import { AlertesModule } from '../alertes/alertes.module';
import { AuthModule } from '../auth/auth.module';
import { DemarchesController } from './demarches.controller';
import { DemarchesService } from './demarches.service';

@Module({
  imports: [AuthModule, AlertesModule],
  controllers: [DemarchesController],
  providers: [DemarchesService],
  exports: [DemarchesService],
})
export class DemarchesModule {}
