import { BadGatewayException } from '@nestjs/common';
import { HttpComparisonModel } from './http-comparison.model';
import type { ComparisonMaterial } from './comparison.model';

const material: ComparisonMaterial = {
  documents: [
    {
      title: 'Bail',
      type: 'Bail',
      summary: 'Bail entre Ada et Ben.',
      facts: [{ label: 'Loyer', value: '800 €', page: 2 }],
      excerpts: [{ page: 2, text: 'loyer mensuel de 800 euros' }],
    },
    {
      title: 'Avenant',
      type: 'Avenant',
      summary: null,
      facts: [{ label: 'Loyer', value: '850 €', page: 1 }],
      excerpts: [],
    },
  ],
};

describe('HttpComparisonModel', () => {
  const fetchImpl = jest.fn();
  const model = new HttpComparisonModel(
    {
      baseUrl: 'https://example.test/v1',
      apiKey: 'secret',
      model: 'small',
    },
    (input, init) => fetchImpl(input, init) as Promise<Response>,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends the two notices and the excerpts, never a storage key', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [
            {
              message: {
                content: '  écart | Loyer | 800 € | 2 | 850 € | 1  ',
              },
            },
          ],
        }),
    });

    await expect(model.compare(material)).resolves.toBe(
      'écart | Loyer | 800 € | 2 | 850 € | 1',
    );

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://example.test/v1/chat/completions');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer secret' });
    if (typeof init.body !== 'string') {
      throw new Error('expected a JSON body');
    }
    const body = JSON.parse(init.body) as {
      messages: { content: string }[];
    };
    const sent = body.messages.map((message) => message.content).join('\n');
    expect(sent).toContain('Bail');
    expect(sent).toContain('Avenant');
    expect(sent).toContain('loyer mensuel de 800 euros');
    expect(sent).toContain('page 2 : Loyer = 800 €');
    expect(sent).not.toContain('storageKey');
    expect(sent).not.toContain('secret-bucket');
    expect(body.messages[0]?.content).toContain('illégale');
    expect(body.messages[0]?.content).toContain('Langues');
    expect(body.messages[0]?.content).toContain('expérience');
  });

  it('puts a user focus before the documents', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [
            { message: { content: 'écart | Loyer | 800 € | 2 | 850 € | 1' } },
          ],
        }),
    });

    await model.compare({ ...material, focus: 'loyers uniquement' });
    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    if (typeof init.body !== 'string') throw new Error('expected a JSON body');
    const body = JSON.parse(init.body) as {
      messages: { content: string }[];
    };
    const user = body.messages[1]?.content ?? '';
    expect(user).toContain('Objectif de comparaison : loyers uniquement');
    expect(user.indexOf('Objectif')).toBeLessThan(user.indexOf('Bail'));
    expect(body.messages[0]?.content).toContain('objectif de comparaison');
  });

  it('rejects an empty model answer', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ choices: [{ message: { content: '  ' } }] }),
    });

    await expect(model.compare(material)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('recovers écart lines from reasoning when content is empty', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [
            {
              message: {
                content: '',
                reasoning:
                  'Think hard.\nécart | Loyer | 800 € | 2 | 850 € | 1\nDone.',
              },
            },
          ],
        }),
    });

    await expect(model.compare(material)).resolves.toBe(
      'écart | Loyer | 800 € | 2 | 850 € | 1',
    );
  });
});
