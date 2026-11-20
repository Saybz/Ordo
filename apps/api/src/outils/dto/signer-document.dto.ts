import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import type {
  SignaturePlacement,
  SignerDocumentRequest,
} from '@ordo/shared-types';

class SignaturePlacementDto implements SignaturePlacement {
  @IsInt()
  @Min(1)
  page!: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  x!: number;

  @IsNumber()
  @Min(0)
  @Max(1)
  y!: number;

  @IsNumber()
  @Min(0.01)
  @Max(1)
  width!: number;

  @IsNumber()
  @Min(0.01)
  @Max(1)
  height!: number;
}

export class SignerDocumentDto implements SignerDocumentRequest {
  @IsString()
  documentId!: string;

  @IsString()
  signatureId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => SignaturePlacementDto)
  placements!: SignaturePlacementDto[];
}
