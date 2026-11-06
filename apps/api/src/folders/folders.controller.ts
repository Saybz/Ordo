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
  folderPaths,
  type AuthUser,
  type FolderDetail,
  type FolderSummary,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { CreateFolderDto } from './dto/create-folder.dto';
import { UpdateFolderDto } from './dto/update-folder.dto';
import { FoldersService } from './folders.service';

@Controller()
@UseGuards(SessionGuard)
export class FoldersController {
  constructor(private readonly folders: FoldersService) {}

  @Post(folderPaths.root)
  create(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateFolderDto,
  ): Promise<FolderSummary> {
    assertDemoAllowsWrite(user);
    return this.folders.create(user.id, body);
  }

  @Get(folderPaths.root)
  list(@CurrentUser() user: AuthUser): Promise<FolderSummary[]> {
    return this.folders.list(user.id);
  }

  @Get(`${folderPaths.root}/:id`)
  get(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<FolderDetail> {
    return this.folders.get(user.id, id);
  }

  @Patch(`${folderPaths.root}/:id`)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateFolderDto,
  ): Promise<FolderSummary> {
    assertDemoAllowsWrite(user);
    return this.folders.update(user.id, id, body);
  }

  @Delete(`${folderPaths.root}/:id`)
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<void> {
    assertDemoAllowsWrite(user);
    await this.folders.delete(user.id, id);
  }
}
