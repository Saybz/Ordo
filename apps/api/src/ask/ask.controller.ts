import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  askActionPaths,
  askPath,
  type AskConfirmResponse,
  type AskProposeResponse,
  type AskResponse,
  type AuthUser,
} from '@ordo/shared-types';
import type { Request } from 'express';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { DemoLlmIpThrottleService } from '../demo/demo-llm-ip-throttle.service';
import { DemoLlmQuotaService } from '../demo/demo-llm-quota.service';
import { clientIp } from '../http/client-ip';
import { AskActionsService } from './ask-actions.service';
import { AskService } from './ask.service';
import { AskConfirmDto } from './dto/ask-confirm.dto';
import { AskDto } from './dto/ask.dto';
import { AskProposeDto } from './dto/ask-propose.dto';

@Controller()
@UseGuards(SessionGuard)
export class AskController {
  constructor(
    private readonly askService: AskService,
    private readonly askActions: AskActionsService,
    private readonly demoLlmQuota: DemoLlmQuotaService,
    private readonly demoLlmIp: DemoLlmIpThrottleService,
  ) {}

  @Post(askPath)
  @HttpCode(200)
  async ask(
    @CurrentUser() user: AuthUser,
    @Body() body: AskDto,
    @Req() req: Request,
  ): Promise<AskResponse> {
    await this.demoLlmIp.consume(user, clientIp(req));
    await this.demoLlmQuota.consume(user);
    return this.askService.ask(user.id, body.question);
  }

  @Post(askActionPaths.propose)
  @HttpCode(200)
  async propose(
    @CurrentUser() user: AuthUser,
    @Body() body: AskProposeDto,
    @Req() req: Request,
  ): Promise<AskProposeResponse> {
    await this.demoLlmIp.consume(user, clientIp(req));
    await this.demoLlmQuota.consume(user);
    return this.askActions.propose(user.id, body.question, body.context);
  }

  @Post(askActionPaths.confirm)
  @HttpCode(200)
  confirm(
    @CurrentUser() user: AuthUser,
    @Body() body: AskConfirmDto,
  ): Promise<AskConfirmResponse> {
    return this.askActions.confirm(user, body);
  }
}
