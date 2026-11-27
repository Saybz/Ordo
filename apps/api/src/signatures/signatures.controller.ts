import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import {
  signatureLimits,
  signaturePaths,
  type AuthUser,
  type SignatureDownloadResponse,
  type SignatureSummary,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { UpdateSignatureDto } from './dto/update-signature.dto';
import {
  SignaturesService,
  type SignatureUploadFile,
} from './signatures.service';

@Controller()
@UseGuards(SessionGuard)
export class SignaturesController {
  constructor(private readonly signatures: SignaturesService) {}

  @Get(signaturePaths.root)
  list(@CurrentUser() user: AuthUser): Promise<SignatureSummary[]> {
    return this.signatures.list(user.id);
  }

  @Post(signaturePaths.root)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: signatureLimits.maxBytes },
    }),
  )
  create(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: SignatureUploadFile | undefined,
    @Body('label') label?: string,
  ): Promise<SignatureSummary> {
    assertDemoAllowsWrite(user);
    return this.signatures.create(user.id, file, label);
  }

  @Patch(signaturePaths.byId(':id'))
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateSignatureDto,
  ): Promise<SignatureSummary> {
    assertDemoAllowsWrite(user);
    return this.signatures.update(user.id, id, body);
  }

  @Delete(signaturePaths.byId(':id'))
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<void> {
    assertDemoAllowsWrite(user);
    await this.signatures.remove(user.id, id);
  }

  @Get(signaturePaths.download(':id'))
  download(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<SignatureDownloadResponse> {
    return this.signatures.download(user.id, id);
  }

  /** PNG binaire (aperçu Signer) — cookie de session, pas MinIO. */
  @Get(signaturePaths.fichier(':id'))
  async fichier(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const file = await this.signatures.readPng(user.id, id);
    const filename = `${file.label || 'signature'}.png`;
    res.set({
      'Content-Type': file.mimeType || 'image/png',
      'Content-Length': String(file.buffer.length),
      'Content-Disposition': `inline; filename="${encodeURIComponent(filename)}"`,
      'Cache-Control': 'private, max-age=60',
    });
    return new StreamableFile(file.buffer);
  }
}
