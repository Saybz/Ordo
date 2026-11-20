import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  outilsPaths,
  type AuthUser,
  type OutilDocumentResult,
} from '@ordo/shared-types';
import { assertDemoAllowsWrite } from '../auth/demo-not-allowed';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { CompresserDocumentDto } from './dto/compresser-document.dto';
import { SignerDocumentDto } from './dto/signer-document.dto';
import { OutilsService } from './outils.service';

@Controller()
@UseGuards(SessionGuard)
export class OutilsController {
  constructor(private readonly outils: OutilsService) {}

  @Post(outilsPaths.signer)
  signer(
    @CurrentUser() user: AuthUser,
    @Body() body: SignerDocumentDto,
  ): Promise<OutilDocumentResult> {
    assertDemoAllowsWrite(user);
    return this.outils.signer(
      user.id,
      body.documentId,
      body.signatureId,
      body.placements,
    );
  }

  @Post(outilsPaths.compresser)
  compresser(
    @CurrentUser() user: AuthUser,
    @Body() body: CompresserDocumentDto,
  ): Promise<OutilDocumentResult> {
    assertDemoAllowsWrite(user);
    return this.outils.compresser(user.id, body.documentId, body.level);
  }
}
