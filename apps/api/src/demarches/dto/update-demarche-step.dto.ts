import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { UpdateDemarcheStepRequest } from '@ordo/shared-types';

export class UpdateDemarcheStepDto implements UpdateDemarcheStepRequest {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  label?: string;

  @IsOptional()
  @IsBoolean()
  done?: boolean;
}
