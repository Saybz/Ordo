import { HttpException } from '@nestjs/common';
import { DemoLlmQuotaService } from './demo-llm-quota.service';

describe('DemoLlmQuotaService', () => {
  const perso = {
    id: 'u1',
    email: 'a@b.c',
    displayName: 'A',
    role: 'perso' as const,
  };
  const demo = {
    id: 'd1',
    email: 'demo@b.c',
    displayName: 'Demo',
    role: 'demo' as const,
  };

  it('skips perso users', async () => {
    const redis = { incr: jest.fn(), expire: jest.fn() };
    const service = new DemoLlmQuotaService(redis as never);
    await service.consume(perso);
    expect(redis.incr).not.toHaveBeenCalled();
  });

  it('allows demo under the daily limit then blocks', async () => {
    process.env.DEMO_LLM_DAILY_LIMIT = '2';
    const redis = {
      incr: jest
        .fn()
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(3),
      expire: jest.fn().mockResolvedValue(1),
    };
    const service = new DemoLlmQuotaService(redis as never);

    await expect(service.consume(demo)).resolves.toBeUndefined();
    await expect(service.consume(demo)).resolves.toBeUndefined();
    try {
      await service.consume(demo);
      throw new Error('expected HttpException');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getResponse()).toMatchObject({
        code: 'demo_llm_daily',
      });
    }
    expect(redis.expire).toHaveBeenCalledTimes(1);

    delete process.env.DEMO_LLM_DAILY_LIMIT;
  });
});
