import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  comparisonPaths,
  type ComparisonProposalsResponse,
  type AuthUser,
} from '@ordo/shared-types';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard } from '../auth/session.guard';
import { CompareProposalsService } from './compare-proposals.service';
import { EcarterComparisonProposalDto } from './dto/ecarter-comparison-proposal.dto';

@Controller()
@UseGuards(SessionGuard)
export class ComparisonsController {
  constructor(private readonly proposals: CompareProposalsService) {}

  @Get(comparisonPaths.proposals)
  list(
    @CurrentUser() user: AuthUser,
    @Query('demarcheId') demarcheId?: string,
  ): Promise<ComparisonProposalsResponse> {
    const scoped = demarcheId?.trim();
    return this.proposals.list(user.id, scoped || undefined);
  }

  @Post(comparisonPaths.ecarter)
  @HttpCode(204)
  async ecarter(
    @CurrentUser() user: AuthUser,
    @Body() body: EcarterComparisonProposalDto,
  ): Promise<void> {
    await this.proposals.ecarter(user.id, body.documentId, body.otherId);
  }
}
