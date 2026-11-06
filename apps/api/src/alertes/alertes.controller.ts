import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  alertePaths,
  type AlerteSummary,
  type AuthUser,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { AlertesService } from './alertes.service';
import { CreateAlerteDto } from './dto/create-alerte.dto';

@Controller()
@UseGuards(SessionGuard)
export class AlertesController {
  constructor(private readonly alertes: AlertesService) {}

  @Post(alertePaths.root)
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateAlerteDto,
  ): Promise<AlerteSummary> {
    assertDemoAllowsWrite(user);
    return this.alertes.create(user.id, body);
  }

  /** Liste des Alertes ouvertes (`dismissedAt` null) du User. */
  @Get(alertePaths.root)
  listOpen(@CurrentUser() user: AuthUser): Promise<AlerteSummary[]> {
    return this.alertes.listOpen(user.id);
  }

  @Post(`${alertePaths.root}/:id/dismiss`)
  @HttpCode(200)
  dismiss(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<AlerteSummary> {
    assertDemoAllowsWrite(user);
    return this.alertes.dismiss(user.id, id);
  }
}
