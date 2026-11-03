import { IsString, ValidateIf } from 'class-validator';
import type { UpdateBoiteRequest } from '@ordo/shared-types';

export class UpdateBoiteDto implements UpdateBoiteRequest {
  /** `null` = racine « Mes documents ». */
  @ValidateIf((_, value) => value !== null)
  @IsString()
  folderId!: string | null;
}
