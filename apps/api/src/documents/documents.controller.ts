import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  documentPaths,
  type AuthUser,
  type DocumentDownloadResponse,
  type DocumentSummary,
} from '@ordo/shared-types';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { DocumentsService, type UploadFile } from './documents.service';

@Controller()
@UseGuards(SessionGuard)
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Post(documentPaths.root)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024 },
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: UploadFile | undefined,
    @Body('title') title?: string,
  ): Promise<DocumentSummary> {
    return this.documents.upload(user.id, file, title);
  }

  @Get(documentPaths.root)
  list(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.list(user.id);
  }

  /** Avant `:id` pour ne pas capturer « a-verifier » comme id. */
  @Get(documentPaths.aVerifier)
  listAVerifier(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.listAVerifier(user.id);
  }

  @Get(`${documentPaths.root}/:id`)
  get(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentSummary> {
    return this.documents.get(user.id, id);
  }

  @Patch(`${documentPaths.root}/:id`)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateDocumentDto,
  ): Promise<DocumentSummary> {
    return this.documents.update(user.id, id, body);
  }

  @Get(`${documentPaths.root}/:id/download`)
  download(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDownloadResponse> {
    return this.documents.download(user.id, id);
  }
}
