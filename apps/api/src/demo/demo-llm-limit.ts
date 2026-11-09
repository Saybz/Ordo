import { HttpException, HttpStatus } from '@nestjs/common';

export type DemoLlmLimitCode = 'demo_llm_ip' | 'demo_llm_daily';

/** 429 démo avec code + délai pour l’UI (pas une panne). */
export function throwDemoLlmLimit(options: {
  code: DemoLlmLimitCode;
  message: string;
  retryAfterSeconds: number;
}): never {
  const retryAfterSeconds = Math.max(1, Math.floor(options.retryAfterSeconds));
  throw new HttpException(
    {
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      message: options.message,
      code: options.code,
      retryAfterSeconds,
    },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}

/** Secondes jusqu’au prochain minuit UTC (quota jour). */
export function secondsUntilUtcMidnight(now = new Date()): number {
  const next = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}
