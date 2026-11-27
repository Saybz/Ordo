import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  documentPaths,
  type AuthUser,
  type Comparison,
  type DocumentARanger,
  type DocumentDetail,
  type DocumentDownloadResponse,
  type DocumentSearchResult,
  type DocumentSummary,
  type NoticeRattrapageResponse,
  type RangementRattrapageResponse,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { ComparisonsService } from '../comparisons/comparisons.service';
import { DemoLlmIpThrottleService } from '../demo/demo-llm-ip-throttle.service';
import { DemoLlmQuotaService } from '../demo/demo-llm-quota.service';
import { clientIp } from '../http/client-ip';
import { DocumentSearchService } from './document-search.service';
import { CompareDocumentsDto } from './dto/compare-documents.dto';
import { CopyDocumentDto } from './dto/copy-document.dto';
import { SearchDocumentsDto } from './dto/search-documents.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { DocumentsService, type UploadFile } from './documents.service';

@Controller()
@UseGuards(SessionGuard)
export class DocumentsController {
  constructor(
    private readonly documents: DocumentsService,
    private readonly documentSearch: DocumentSearchService,
    private readonly comparisons: ComparisonsService,
    private readonly demoLlmQuota: DemoLlmQuotaService,
    private readonly demoLlmIp: DemoLlmIpThrottleService,
  ) {}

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
    @Body('folderId') folderId?: string,
  ): Promise<DocumentSummary> {
    assertDemoAllowsWrite(user);
    return this.documents.upload(user.id, file, title, folderId);
  }

  @Get(documentPaths.root)
  list(
    @CurrentUser() user: AuthUser,
    @Query('location') location?: string,
  ): Promise<DocumentSummary[]> {
    return this.documents.list(user.id, location);
  }

  /** Avant `:id` pour ne pas capturer « a-verifier », « non-lus » ou « recherche » comme id. */
  @Get(documentPaths.aVerifier)
  listAVerifier(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.listAVerifier(user.id);
  }

  @Get(documentPaths.nonLus)
  listNonLus(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.listNonLus(user.id);
  }

  @Get(documentPaths.recherche)
  search(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchDocumentsDto,
  ): Promise<DocumentSearchResult[]> {
    return this.documentSearch.search(user.id, query.q);
  }

  /** Avant `:id` : liste des prêts sans Notice. */
  @Get(documentPaths.sansNotice)
  listSansNotice(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.listSansNotice(user.id);
  }

  /** Avant `:id` : prêts qui ont une Notice, pour choisir le second Document. */
  @Get(documentPaths.avecNotice)
  listAvecNotice(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.listAvecNotice(user.id);
  }

  /** Avant `:id` : Documents à la racine avec un rangement proposé. */
  @Get(documentPaths.aRanger)
  listARanger(@CurrentUser() user: AuthUser): Promise<DocumentARanger[]> {
    return this.documents.listARanger(user.id);
  }

  /** Avant `:id` : prêts à la racine qui peuvent encore recevoir une proposition. */
  @Get(documentPaths.sansRangement)
  listSansRangement(@CurrentUser() user: AuthUser): Promise<DocumentSummary[]> {
    return this.documents.listSansRangement(user.id);
  }

  @Post(documentPaths.noticesRattraper)
  @HttpCode(200)
  rattraperNotices(
    @CurrentUser() user: AuthUser,
  ): Promise<NoticeRattrapageResponse> {
    assertDemoAllowsWrite(user);
    return this.documents.rattraperNotices(user.id);
  }

  @Post(documentPaths.rangementsRattraper)
  @HttpCode(200)
  rattraperRangements(
    @CurrentUser() user: AuthUser,
  ): Promise<RangementRattrapageResponse> {
    assertDemoAllowsWrite(user);
    return this.documents.rattraperRangements(user.id);
  }

  @Get(`${documentPaths.root}/:id`)
  get(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    return this.documents.get(user.id, id);
  }

  @Patch(`${documentPaths.root}/:id`)
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateDocumentDto,
  ): Promise<DocumentSummary> {
    assertDemoAllowsWrite(user);
    return this.documents.update(user.id, id, body);
  }

  @Post(`${documentPaths.root}/:id/copy`)
  copy(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: CopyDocumentDto,
  ): Promise<DocumentSummary> {
    assertDemoAllowsWrite(user);
    return this.documents.copy(user.id, id, body);
  }

  @Delete(`${documentPaths.root}/:id`)
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<void> {
    assertDemoAllowsWrite(user);
    return this.documents.remove(user.id, id);
  }

  @Post(documentPaths.ouvert(':id'))
  @HttpCode(200)
  markOpened(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    return this.documents.markOpened(user.id, id);
  }

  @Post(documentPaths.relire(':id'))
  @HttpCode(200)
  reread(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentSummary> {
    assertDemoAllowsWrite(user);
    return this.documents.reread(user.id, id);
  }

  @Post(documentPaths.decrire(':id'))
  @HttpCode(200)
  decrire(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    assertDemoAllowsWrite(user);
    return this.documents.decrire(user.id, id);
  }

  @Post(documentPaths.comparer(':id'))
  @HttpCode(200)
  async compare(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: CompareDocumentsDto,
    @Req() req: Request,
  ): Promise<Comparison> {
    await this.demoLlmIp.consume(user, clientIp(req));
    await this.demoLlmQuota.consume(user);
    return this.comparisons.compare(user.id, id, body.documentIds, body.focus);
  }

  @Post(documentPaths.redecrire(':id'))
  @HttpCode(200)
  redecrire(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    assertDemoAllowsWrite(user);
    return this.documents.redecrire(user.id, id);
  }

  @Post(documentPaths.ignorerFait(':id', ':factId'))
  @HttpCode(200)
  ignorerFait(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('factId') factId: string,
  ): Promise<DocumentDetail> {
    assertDemoAllowsWrite(user);
    return this.documents.ignorerFait(user.id, id, factId);
  }

  @Post(documentPaths.ranger(':id'))
  @HttpCode(200)
  ranger(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    return this.documents.ranger(user.id, id);
  }

  @Post(documentPaths.ecarterRangement(':id'))
  @HttpCode(200)
  ecarterRangement(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    return this.documents.ecarterRangement(user.id, id);
  }

  @Post(documentPaths.ecarterDoublon(':id'))
  @HttpCode(200)
  ecarterDoublon(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDetail> {
    return this.documents.ecarterDoublon(user.id, id);
  }

  @Get(`${documentPaths.root}/:id/download`)
  download(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<DocumentDownloadResponse> {
    return this.documents.download(user.id, id);
  }

  /** Fichier binaire (aperçu / téléchargement) — cookie de session, pas MinIO. */
  @Get(documentPaths.fichier(':id'))
  async fichier(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.documents.readFile(user.id, id);
    res.set({
      'Content-Type': file.mimeType,
      'Content-Length': String(file.buffer.length),
      'Content-Disposition': `inline; filename="${encodeURIComponent(file.originalFilename)}"`,
      'Cache-Control': 'private, max-age=60',
    });
    return new StreamableFile(file.buffer);
  }

  /** Miniature grille (JPEG) — cookie de session, pas MinIO. */
  @Get(documentPaths.apercu(':id'))
  async apercu(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.documents.readPreview(user.id, id);
    res.set({
      'Content-Type': file.mimeType,
      'Content-Length': String(file.buffer.length),
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, max-age=86400',
    });
    return new StreamableFile(file.buffer);
  }
}
