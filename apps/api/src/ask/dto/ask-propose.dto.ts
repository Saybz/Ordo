import { Type } from 'class-transformer';
import {
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  askQuestionLength,
  type AskContext,
  type AskProposeRequest,
} from '@ordo/shared-types';

class AskContextDto implements AskContext {
  @IsOptional()
  @IsString()
  documentId?: string;

  @IsOptional()
  @IsString()
  folderId?: string;

  @IsOptional()
  @IsString()
  demarcheId?: string;
}

export class AskProposeDto implements AskProposeRequest {
  @IsString()
  @MinLength(askQuestionLength.min)
  @MaxLength(askQuestionLength.max)
  question!: string;

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AskContextDto)
  context?: AskContextDto;
}
