import { IsBoolean, IsOptional, IsString, ValidateIf } from 'class-validator';
import type { UpdateDocumentRequest } from '@ordo/shared-types';

export class UpdateDocumentDto implements UpdateDocumentRequest {
  @IsOptional()
  @IsBoolean()
  favori?: boolean;

  /** `null` = racine : `IsOptional` laisserait passer null sans le distinguer d'absent. */
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString()
  folderId?: string | null;
}
