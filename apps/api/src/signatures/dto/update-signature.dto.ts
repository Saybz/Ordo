import { IsString, MaxLength, MinLength } from 'class-validator';
import type { UpdateSignatureRequest } from '@ordo/shared-types';

export class UpdateSignatureDto implements UpdateSignatureRequest {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  label!: string;
}
