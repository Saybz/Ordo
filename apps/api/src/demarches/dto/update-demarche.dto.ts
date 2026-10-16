import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import type { DemarcheState, UpdateDemarcheRequest } from '@ordo/shared-types';

export class UpdateDemarcheDto implements UpdateDemarcheRequest {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dueOn?: string | null;

  @IsOptional()
  @IsIn(['en_cours', 'terminee'])
  state?: DemarcheState;
}
