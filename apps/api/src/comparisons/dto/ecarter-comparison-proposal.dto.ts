import { IsString, MinLength } from 'class-validator';
import type { EcarterComparisonProposalRequest } from '@ordo/shared-types';

export class EcarterComparisonProposalDto
  implements EcarterComparisonProposalRequest
{
  @IsString()
  @MinLength(1)
  documentId!: string;

  @IsString()
  @MinLength(1)
  otherId!: string;
}
