import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { askQuestionLength, type AskRequest } from '@ordo/shared-types';

export class AskDto implements AskRequest {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(askQuestionLength.min)
  @MaxLength(askQuestionLength.max)
  question!: string;
}
