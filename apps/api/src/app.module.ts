import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { FoldersModule } from './folders/folders.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { SessionsModule } from './sessions/sessions.module';

@Module({
  imports: [
    PrismaModule,
    SessionsModule,
    AuthModule,
    FoldersModule,
    HealthModule,
  ],
})
export class AppModule {}
