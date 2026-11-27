import { Module } from '@nestjs/common';
import { DoublonsService } from './doublons.service';

@Module({
  providers: [DoublonsService],
  exports: [DoublonsService],
})
export class DoublonsModule {}
