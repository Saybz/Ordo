import { Type } from 'class-transformer';
import { IsInt, IsString, MaxLength, Min, MinLength } from 'class-validator';
import type { CreateAlerteRequest } from '@ordo/shared-types';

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
}
