import { HttpException } from '@nestjs/common';
import { DemoLlmIpThrottleService } from './demo-llm-ip-throttle.service';

describe('DemoLlmIpThrottleService', () => {
  const redis = {
    incr: jest.fn(),
    expire: jest.fn(),
    ttl: jest.fn(),
  };
  const service = new DemoLlmIpThrottleService(redis as never);
  const demo = {
    id: 'd1',
    email: 'demo@b.c',
    displayName: 'Camille',
    role: 'demo' as const,
  };
  const perso = {
    id: 'p1',
    email: 'vous@b.c',
    displayName: 'Vous',
    role: 'perso' as const,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('skips perso users', async () => {
    await expect(service.consume(perso, '1.2.3.4')).resolves.toBeUndefined();
    expect(redis.incr).not.toHaveBeenCalled();
  });

  it('allows demo under the IP window then blocks', async () => {
    process.env.DEMO_LLM_IP_LIMIT = '2';
    process.env.DEMO_LLM_IP_WINDOW_SECONDS = '60';
    redis.incr
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3);
    redis.expire.mockResolvedValue(1);
    redis.ttl.mockResolvedValue(47);

    await expect(service.consume(demo, '9.9.9.9')).resolves.toBeUndefined();
    await expect(service.consume(demo, '9.9.9.9')).resolves.toBeUndefined();
    try {
      await service.consume(demo, '9.9.9.9');
      throw new Error('expected HttpException');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getResponse()).toMatchObject({
        code: 'demo_llm_ip',
        retryAfterSeconds: 47,
      });
    }

    expect(redis.incr).toHaveBeenCalledWith('demo-llm-ip:9.9.9.9');
    expect(redis.expire).toHaveBeenCalledWith('demo-llm-ip:9.9.9.9', 60);

    delete process.env.DEMO_LLM_IP_LIMIT;
    delete process.env.DEMO_LLM_IP_WINDOW_SECONDS;
  });
});
