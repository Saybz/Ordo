import { IsDefined, IsString, ValidateIf } from 'class-validator';
import type { CopyDocumentRequest } from '@ordo/shared-types';

export class CopyDocumentDto implements CopyDocumentRequest {
  /** Requis ; `null` = racine. */
  @IsDefined()
  @ValidateIf((_, value) => value !== null)
  @IsString()
  folderId!: string | null;
}
