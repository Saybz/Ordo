import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  askActionPaths,
  askPath,
  type AskConfirmResponse,
  type AskProposeResponse,
  type AskResponse,
  type AuthUser,
} from '@ordo/shared-types';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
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
  ) {}

  @Post(askPath)
  @HttpCode(200)
  ask(
    @CurrentUser() user: AuthUser,
    @Body() body: AskDto,
  ): Promise<AskResponse> {
    return this.askService.ask(user.id, body.question);
  }

  @Post(askActionPaths.propose)
  @HttpCode(200)
  propose(
    @CurrentUser() user: AuthUser,
    @Body() body: AskProposeDto,
  ): Promise<AskProposeResponse> {
    return this.askActions.propose(user.id, body.question, body.context);
  }

  @Post(askActionPaths.confirm)
  @HttpCode(200)
  confirm(
    @CurrentUser() user: AuthUser,
    @Body() body: AskConfirmDto,
  ): Promise<AskConfirmResponse> {
    return this.askActions.confirm(user.id, body);
  }
}
