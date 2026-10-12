import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type { AlertePriority, CreateAlerteRequest } from '@ordo/shared-types';

export class CreateAlerteDto implements CreateAlerteRequest {
  @IsString()
  @MinLength(1)
  documentId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  page!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(500)
  message!: string;

  @IsOptional()
  @IsIn(['urgente', 'a_noter'])
  priority?: AlertePriority;

  /** Date limite `AAAA-MM-JJ`, seulement pour une urgente. */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dueOn?: string | null;
}
