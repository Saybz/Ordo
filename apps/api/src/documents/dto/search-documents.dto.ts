import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { documentSearchQueryLength } from '@ordo/shared-types';

export class SearchDocumentsDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(documentSearchQueryLength.min)
  @MaxLength(documentSearchQueryLength.max)
  q!: string;
}
