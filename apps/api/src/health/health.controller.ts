import { Controller, Get } from '@nestjs/common';
import {
  buildHealthResponse,
  healthPath,
  type HealthResponse,
} from '@ordo/shared-types';

@Controller()
export class HealthController {
  @Get(healthPath)
  getHealth(): HealthResponse {
    return buildHealthResponse();
  }
}
