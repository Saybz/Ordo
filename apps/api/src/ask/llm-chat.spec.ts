import {
  assistantMessageText,
  chatCompletionBody,
  isReasoningChatModel,
  structuredTailFromReasoning,
} from './llm-chat';

describe('llm-chat', () => {
  it('detects gpt-oss style reasoning models', () => {
    expect(isReasoningChatModel('openai/gpt-oss-20b')).toBe(true);
    expect(isReasoningChatModel('llama-3.3-70b-versatile')).toBe(false);
  });

  it('adds low effort and a completion budget for reasoning models', () => {
    expect(
      chatCompletionBody(
        {
          baseUrl: 'https://example.test/v1',
          apiKey: 'k',
          model: 'openai/gpt-oss-20b',
        },
        [{ role: 'user', content: 'hi' }],
      ),
    ).toMatchObject({
      model: 'openai/gpt-oss-20b',
      reasoning_effort: 'low',
      max_completion_tokens: 2048,
    });
  });

  it('leaves non-reasoning models unchanged', () => {
    expect(
      chatCompletionBody(
        {
          baseUrl: 'https://example.test/v1',
          apiKey: 'k',
          model: 'mistral-small',
        },
        [{ role: 'user', content: 'hi' }],
      ),
    ).toEqual({
      model: 'mistral-small',
      temperature: 0,
      messages: [{ role: 'user', content: 'hi' }],
    });
  });

  it('prefers content, then structured lines left in reasoning', () => {
    expect(
      assistantMessageText({ content: '  écart | A | 1 | 1 | 2 | 1  ' }),
    ).toBe('écart | A | 1 | 1 | 2 | 1');
    expect(
      assistantMessageText({
        content: '',
        reasoning: 'Think…\nécart | Loyer | 800 | 1 | 850 | 2\nDone.',
      }),
    ).toBe('écart | Loyer | 800 | 1 | 850 | 2');
    expect(
      assistantMessageText({ content: '', reasoning: 'Only prose, no lines.' }),
    ).toBeNull();
    expect(assistantMessageText({ content: '   ' })).toBeNull();
  });

  it('reads aucune or écart lines from reasoning as a last resort', () => {
    expect(
      structuredTailFromReasoning('Long think.\nAucune différence.\naucune\n'),
    ).toBe('aucune');
    expect(
      structuredTailFromReasoning(
        'Think…\nécart | Loyer | 800 | 1 | 850 | 2\nDone.',
      ),
    ).toBe('écart | Loyer | 800 | 1 | 850 | 2');
  });
});
