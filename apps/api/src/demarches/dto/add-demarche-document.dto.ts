import { IsString, MinLength } from 'class-validator';
import type { AddDemarcheDocumentRequest } from '@ordo/shared-types';

export class AddDemarcheDocumentDto implements AddDemarcheDocumentRequest {
  @IsString()
  @MinLength(1)
  documentId!: string;
}
