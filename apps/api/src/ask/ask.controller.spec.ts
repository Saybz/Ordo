import { AskController } from './ask.controller';

describe('AskController', () => {
  const askService = { ask: jest.fn() };
  const controller = new AskController(askService as never);
  const user = { id: 'u1', email: 'ada@example.com', displayName: 'Ada' };

  it('asks for the current user', async () => {
    askService.ask.mockResolvedValue({ answer: 'ok', sources: [] });
    await controller.ask(user, { question: 'préavis' });
    expect(askService.ask).toHaveBeenCalledWith('u1', 'préavis');
  });
});
