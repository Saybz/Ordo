import { AskController } from './ask.controller';

describe('AskController', () => {
  const askService = { ask: jest.fn() };
  const askActions = { propose: jest.fn(), confirm: jest.fn() };
  const demoLlmQuota = { consume: jest.fn().mockResolvedValue(undefined) };
  const demoLlmIp = { consume: jest.fn().mockResolvedValue(undefined) };
  const controller = new AskController(
    askService as never,
    askActions as never,
    demoLlmQuota as never,
    demoLlmIp as never,
  );
  const user = {
    id: 'u1',
    email: 'ada@example.com',
    displayName: 'Ada',
    role: 'perso' as const,
  };
  const req = { headers: {}, ip: '127.0.0.1' } as never;

  it('asks for the current user', async () => {
    askService.ask.mockResolvedValue({ answer: 'ok', sources: [] });
    await controller.ask(user, { question: 'préavis' }, req);
    expect(demoLlmIp.consume).toHaveBeenCalled();
    expect(askService.ask).toHaveBeenCalledWith('u1', 'préavis');
  });

  it('proposes an action with context', async () => {
    askActions.propose.mockResolvedValue({ kind: 'clarify', message: '…' });
    await controller.propose(
      user,
      {
        question: 'compare ce document',
        context: { documentId: 'd1' },
      },
      req,
    );
    expect(askActions.propose).toHaveBeenCalledWith(
      'u1',
      'compare ce document',
      {
        documentId: 'd1',
      },
    );
  });

  it('confirms a proposal', async () => {
    askActions.confirm.mockResolvedValue({
      kind: 'done',
      action: 'comparer',
      href: '/documents/d1/comparer?avec=d2',
      message: 'ok',
    });
    await controller.confirm(user, {
      proposalId: 'tok',
      chosenDocumentId: 'd2',
    });
    expect(askActions.confirm).toHaveBeenCalledWith(user, {
      proposalId: 'tok',
      chosenDocumentId: 'd2',
    });
  });
});
