import { IsString, MaxLength, MinLength } from 'class-validator';
import type { CreateDemarcheStepRequest } from '@ordo/shared-types';

export class CreateDemarcheStepDto implements CreateDemarcheStepRequest {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  label!: string;
}
