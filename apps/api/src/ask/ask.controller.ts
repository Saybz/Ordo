import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { askPath, type AskResponse, type AuthUser } from '@ordo/shared-types';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { AskService } from './ask.service';
import { AskDto } from './dto/ask.dto';

@Controller()
@UseGuards(SessionGuard)
export class AskController {
  constructor(private readonly askService: AskService) {}

  @Post(askPath)
  @HttpCode(200)
  ask(
    @CurrentUser() user: AuthUser,
    @Body() body: AskDto,
  ): Promise<AskResponse> {
    return this.askService.ask(user.id, body.question);
  }
}
