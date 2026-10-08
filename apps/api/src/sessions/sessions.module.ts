import { Global, Inject, Module, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { loadSessionConfig } from './session-config';
import { SESSION_CONFIG } from './session.tokens';
import { SessionsService } from './sessions.service';

@Global()
@Module({
  providers: [
    {
      provide: SESSION_CONFIG,
      useFactory: () => loadSessionConfig(),
    },
    {
      provide: REDIS_CLIENT,
      useFactory: (config: ReturnType<typeof loadSessionConfig>) => {
        return new Redis(config.redisUrl, {
          maxRetriesPerRequest: 1,
          lazyConnect: true,
        });
      },
      inject: [SESSION_CONFIG],
    },
    SessionsService,
  ],
  exports: [SessionsService, SESSION_CONFIG, REDIS_CLIENT],
})
export class SessionsModule implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async onModuleDestroy(): Promise<void> {
    if (this.redis.status !== 'end') {
      await this.redis.quit();
    }
  }
}
