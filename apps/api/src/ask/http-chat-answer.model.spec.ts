import { BadGatewayException } from '@nestjs/common';
import { HttpChatAnswerModel } from './http-chat-answer.model';
import { loadLlmConfig } from './llm-config';

const source = {
  documentId: 'd1',
  title: 'Bail',
  location: 'Logement',
  page: 2,
  excerpt: 'préavis de trois mois',
};

describe('loadLlmConfig', () => {
  it('is null unless url, key and model are all set', () => {
    expect(loadLlmConfig({})).toBeNull();
    expect(
      loadLlmConfig({
        ORDO_LLM_BASE_URL: 'https://example.test/v1/',
        ORDO_LLM_API_KEY: 'secret',
        ORDO_LLM_MODEL: 'small',
      }),
    ).toEqual({
      baseUrl: 'https://example.test/v1',
      apiKey: 'secret',
      model: 'small',
    });
  });
});

describe('HttpChatAnswerModel', () => {
  const fetchImpl = jest.fn();
  const model = new HttpChatAnswerModel(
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

  it('sends the question and excerpts, never a storage key', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          choices: [{ message: { content: '  Trois mois [1].  ' } }],
        }),
    });

    await expect(model.answer('préavis', [source])).resolves.toBe(
      'Trois mois [1].',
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
    const user = body.messages.map((message) => message.content).join('\n');
    expect(user).toContain('préavis');
    expect(user).toContain('Bail');
    expect(user).toContain('(Logement), page 2');
    expect(user).not.toContain('storageKey');
    expect(body.messages[0]?.content).toContain('Extraits :');
    expect(body.messages[0]?.content).toContain('pas de Markdown');
    expect(user).toContain('illégale');
  });

  it('rejects an empty model answer', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ choices: [{ message: { content: '  ' } }] }),
    });

    await expect(model.answer('préavis', [source])).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('rejects a failed HTTP call without exposing the body', async () => {
    fetchImpl.mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({}),
    });

    await expect(model.answer('préavis', [source])).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});
