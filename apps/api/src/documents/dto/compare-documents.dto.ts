import { IsString, MaxLength, MinLength } from 'class-validator';
import type { CompareDocumentsRequest } from '@ordo/shared-types';

/** Le second Document. Le premier est dans le chemin. */
export class CompareDocumentsDto implements CompareDocumentsRequest {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  documentId!: string;
}
