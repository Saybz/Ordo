import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { authPaths, type AuthUser } from '@ordo/shared-types';
import type { Request, Response } from 'express';
import { SESSION_CONFIG, type SessionConfig } from '../sessions/session.tokens';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { DemoLoginThrottleGuard } from './demo-login-throttle.guard';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RegisterThrottleGuard } from './register-throttle.guard';
import { SessionGuard } from './session.guard';

@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(SESSION_CONFIG) private readonly sessionConfig: SessionConfig,
  ) {}

  @Post(authPaths.register)
  @UseGuards(RegisterThrottleGuard)
  async register(
    @Body() body: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthUser> {
    const { user, sessionId, ttlSeconds } = await this.auth.register(body);
    this.setSessionCookie(res, sessionId, ttlSeconds);
    return user;
  }

  @Post(authPaths.login)
  @HttpCode(200)
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthUser> {
    const { user, sessionId, ttlSeconds } = await this.auth.login(body);
    this.setSessionCookie(res, sessionId, ttlSeconds);
    return user;
  }

  @Post(authPaths.demo)
  @HttpCode(200)
  @UseGuards(DemoLoginThrottleGuard)
  async demo(@Res({ passthrough: true }) res: Response): Promise<AuthUser> {
    const { user, sessionId, ttlSeconds } = await this.auth.loginDemo();
    this.setSessionCookie(res, sessionId, ttlSeconds);
    return user;
  }

  @Post(authPaths.logout)
  @HttpCode(204)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const sessionId = req.cookies?.[this.sessionConfig.cookieName] as
      string | undefined;
    await this.auth.logout(sessionId);
    res.clearCookie(this.sessionConfig.cookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.sessionConfig.secureCookie,
      path: '/',
    });
  }

  @Get(authPaths.me)
  @UseGuards(SessionGuard)
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }

  private setSessionCookie(
    res: Response,
    sessionId: string,
    ttlSeconds: number,
  ): void {
    res.cookie(this.sessionConfig.cookieName, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.sessionConfig.secureCookie,
      maxAge: ttlSeconds * 1000,
      path: '/',
    });
  }
}
