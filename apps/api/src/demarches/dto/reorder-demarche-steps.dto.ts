import { ArrayMaxSize, ArrayMinSize, IsArray, IsString } from 'class-validator';
import {
  demarcheStepLimit,
  type ReorderDemarcheStepsRequest,
} from '@ordo/shared-types';

export class ReorderDemarcheStepsDto implements ReorderDemarcheStepsRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(demarcheStepLimit)
  @IsString({ each: true })
  stepIds!: string[];
}
