import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  demarchePaths,
  type AuthUser,
  type DemarcheDetail,
  type DemarcheSummary,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { AddDemarcheDocumentDto } from './dto/add-demarche-document.dto';
import { CreateDemarcheDto } from './dto/create-demarche.dto';
import { UpdateDemarcheDto } from './dto/update-demarche.dto';
import { DemarchesService } from './demarches.service';

@Controller()
@UseGuards(SessionGuard)
export class DemarchesController {
  constructor(private readonly demarches: DemarchesService) {}

  @Post(demarchePaths.root)
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateDemarcheDto,
  ): Promise<DemarcheSummary> {
    assertDemoAllowsWrite(user);
    return this.demarches.create(user.id, body);
  }

  @Get(demarchePaths.root)
  list(@CurrentUser() user: AuthUser): Promise<DemarcheSummary[]> {
    return this.demarches.list(user.id);
  }

  @Get(`${demarchePaths.root}/:id`)
  get(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DemarcheDetail> {
    return this.demarches.get(user.id, id);
  }

  @Patch(`${demarchePaths.root}/:id`)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateDemarcheDto,
  ): Promise<DemarcheSummary> {
    assertDemoAllowsWrite(user);
    return this.demarches.update(user.id, id, body);
  }

  @Delete(`${demarchePaths.root}/:id`)
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<void> {
    assertDemoAllowsWrite(user);
    await this.demarches.delete(user.id, id);
  }

  @Post(`${demarchePaths.root}/:id/documents`)
  addDocument(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: AddDemarcheDocumentDto,
  ): Promise<DemarcheDetail> {
    assertDemoAllowsWrite(user);
    return this.demarches.addDocument(user.id, id, body);
  }

  @Delete(`${demarchePaths.root}/:id/documents/:documentId`)
  removeDocument(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('documentId') documentId: string,
  ): Promise<DemarcheDetail> {
    assertDemoAllowsWrite(user);
    return this.demarches.removeDocument(user.id, id, documentId);
  }
}
