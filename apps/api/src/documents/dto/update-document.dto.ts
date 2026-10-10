import { IsBoolean } from 'class-validator';
import type { UpdateDocumentRequest } from '@ordo/shared-types';

export class UpdateDocumentDto implements UpdateDocumentRequest {
  @IsBoolean()
  favori!: boolean;
}
