import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { AskConfirmRequest } from '@ordo/shared-types';

export class AskConfirmDto implements AskConfirmRequest {
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  proposalId!: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  chosenDocumentId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  demarcheName?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  chosenDemarcheId?: string;
}
