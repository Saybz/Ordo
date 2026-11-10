import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DemoLoginThrottleGuard } from './demo-login-throttle.guard';
import { RegisterThrottleGuard } from './register-throttle.guard';
import { SessionGuard } from './session.guard';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionGuard,
    DemoLoginThrottleGuard,
    RegisterThrottleGuard,
  ],
  exports: [AuthService, SessionGuard],
})
export class AuthModule {}
