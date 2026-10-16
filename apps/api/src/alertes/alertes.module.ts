import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AlertesController } from './alertes.controller';
import { AlertesService } from './alertes.service';

@Module({
  imports: [AuthModule],
  controllers: [AlertesController],
  providers: [AlertesService],
  exports: [AlertesService],
})
export class AlertesModule {}
