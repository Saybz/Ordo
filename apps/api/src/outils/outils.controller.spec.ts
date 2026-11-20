import { OutilsController } from './outils.controller';

describe('OutilsController', () => {
  const user = {
    id: 'u1',
    email: 'u1@example.com',
    displayName: 'U1',
    role: 'perso' as const,
  };
  const outils = {
    signer: jest.fn().mockResolvedValue({ document: { id: 'd2' } }),
    compresser: jest.fn().mockResolvedValue({ document: { id: 'd3' } }),
  };
  const controller = new OutilsController(outils as never);

  beforeEach(() => jest.clearAllMocks());

  it('delegates signer and compresser', async () => {
    const placements = [{ page: 1, x: 0.1, y: 0.2, width: 0.3, height: 0.1 }];
    await controller.signer(user, {
      documentId: 'd1',
      signatureId: 's1',
      placements,
    });
    await controller.compresser(user, { documentId: 'd1', level: 'moyen' });

    expect(outils.signer).toHaveBeenCalledWith('u1', 'd1', 's1', placements);
    expect(outils.compresser).toHaveBeenCalledWith('u1', 'd1', 'moyen');
  });
});
