import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  COMPARISON_FOCUS_MAX,
  COMPARISON_MAX_DOCUMENTS,
  type CompareDocumentsRequest,
} from '@ordo/shared-types';

/** Autres Documents (1 à 3). Le premier est dans le chemin. */
export class CompareDocumentsDto implements CompareDocumentsRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(COMPARISON_MAX_DOCUMENTS - 1)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(64, { each: true })
  documentIds!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(COMPARISON_FOCUS_MAX)
  focus?: string;
}
