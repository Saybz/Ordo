import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  BOITE_BROUILLON_MAX_DOCS,
  type CreateBoiteBrouillonRequest,
} from '@ordo/shared-types';

export class CreateBrouillonDto implements CreateBoiteBrouillonRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(BOITE_BROUILLON_MAX_DOCS)
  @IsString({ each: true })
  documentIds!: string[];

  @IsString()
  @MaxLength(2000)
  to!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subject?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10_000)
  body?: string;
}
