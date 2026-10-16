import { BadGatewayException } from '@nestjs/common';
import { loadEmbeddingConfig } from './embedding-config';
import { HttpPageEmbedder } from './http-page-embedder';

describe('loadEmbeddingConfig', () => {
  it('is null unless embedding url and model are set', () => {
    expect(
      loadEmbeddingConfig({
        ORDO_LLM_BASE_URL: 'https://example.test/v1',
        ORDO_LLM_API_KEY: 'secret',
        ORDO_LLM_MODEL: 'chat',
        ORDO_EMBEDDING_MODEL: 'nomic-embed-text',
      }),
    ).toBeNull();
    expect(
      loadEmbeddingConfig({
        ORDO_EMBEDDING_BASE_URL: 'http://127.0.0.1:11434/v1/',
        ORDO_EMBEDDING_MODEL: 'nomic-embed-text',
      }),
    ).toEqual({
      baseUrl: 'http://127.0.0.1:11434/v1',
      apiKey: 'local',
      model: 'nomic-embed-text',
    });
  });

  it('prefers the embedding key over the chat key', () => {
    expect(
      loadEmbeddingConfig({
        ORDO_EMBEDDING_BASE_URL: 'http://127.0.0.1:11434/v1',
        ORDO_EMBEDDING_MODEL: 'nomic-embed-text',
        ORDO_LLM_API_KEY: 'chat-secret',
        ORDO_EMBEDDING_API_KEY: 'embed-secret',
      }),
    ).toMatchObject({ apiKey: 'embed-secret' });
  });
});

describe('HttpPageEmbedder', () => {
  const fetchImpl = jest.fn();
  const embedder = new HttpPageEmbedder(
    {
      baseUrl: 'https://example.test/v1',
      apiKey: 'secret',
      model: 'nomic-embed-text-v1_5',
    },
    (input, init) => fetchImpl(input, init) as Promise<Response>,
  );

  beforeEach(() => {
    fetchImpl.mockReset();
  });

  it('posts the texts and returns vectors in input order', async () => {
    fetchImpl.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: [
            { index: 1, embedding: [0.2] },
            { index: 0, embedding: [0.1] },
          ],
        }),
    });

    await expect(embedder.embed(['bail', 'avis'])).resolves.toEqual([
      [0.1],
      [0.2],
    ]);

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://example.test/v1/embeddings');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer secret' });
    const body = init.body;
    expect(typeof body).toBe('string');
    expect(JSON.parse(body as string)).toEqual({
      model: 'nomic-embed-text-v1_5',
      input: ['bail', 'avis'],
      encoding_format: 'float',
    });
  });

  it('does not call the provider for an empty list', async () => {
    await expect(embedder.embed([])).resolves.toEqual([]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('hides a provider failure', async () => {
    fetchImpl.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: 'nope' }),
    });
    await expect(embedder.embed(['bail'])).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});
