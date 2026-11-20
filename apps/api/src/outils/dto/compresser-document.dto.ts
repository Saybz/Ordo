import { IsIn, IsString } from 'class-validator';
import type {
  CompressLevel,
  CompresserDocumentRequest,
} from '@ordo/shared-types';

export class CompresserDocumentDto implements CompresserDocumentRequest {
  @IsString()
  documentId!: string;

  @IsIn(['peu', 'moyen', 'beaucoup'])
  level!: CompressLevel;
}
