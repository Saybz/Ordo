import { parseReadingAlertes } from './parse-reading-alertes';

const pages = new Set([1, 2]);

describe('parseReadingAlertes', () => {
  it('clears Alertes when the model says aucune', () => {
    expect(parseReadingAlertes('aucune', pages)).toEqual({
      replace: true,
      alertes: [],
    });
  });

  it('keeps urgente first and drops unknown pages, illegal lines and duplicates', () => {
    const raw = [
      '2 | a_noter | Renouveler l’attestation',
      '9 | urgente | Date limite le 15 avril',
      '1 | urgente | Reste à payer 320 euros, date limite le 15 avril',
      '1 | urgente | Cette clause est illégale',
      '1 | urgente | Reste à payer 320 euros, date limite le 15 avril',
      '2 | urgente | Somme restant à payer : 80 euros avant le 2 mai',
    ].join('\n');

    expect(parseReadingAlertes(raw, pages)).toEqual({
      replace: true,
      alertes: [
        {
          page: 1,
          priority: 'urgente',
          dueOn: null,
          message: 'Reste à payer 320 euros, date limite le 15 avril',
        },
        {
          page: 2,
          priority: 'urgente',
          dueOn: null,
          message: 'Somme restant à payer : 80 euros avant le 2 mai',
        },
        {
          page: 2,
          priority: 'a_noter',
          dueOn: null,
          message: 'Renouveler l’attestation',
        },
      ],
    });
  });

  it('keeps at most three, urgentes first', () => {
    const raw = [
      '1 | a_noter | Un fait',
      '1 | urgente | Échéance le 1er mars',
      '2 | urgente | Échéance le 2 mars',
      '2 | urgente | Échéance le 3 mars',
      '1 | urgente | Échéance le 4 mars',
    ].join('\n');

    const parsed = parseReadingAlertes(raw, pages);
    expect(parsed.replace).toBe(true);
    if (!parsed.replace) return;
    expect(parsed.alertes).toHaveLength(3);
    expect(parsed.alertes.map((alerte) => alerte.priority)).toEqual([
      'urgente',
      'urgente',
      'urgente',
    ]);
  });

  it('accepts the word page when the Document has a single page', () => {
    expect(
      parseReadingAlertes(
        'page | urgente | Montant dû de 86 euros à payer avant le 15 avril 2026.',
        new Set([1]),
      ),
    ).toEqual({
      replace: true,
      alertes: [
        {
          page: 1,
          priority: 'urgente',
          dueOn: null,
          message: 'Montant dû de 86 euros à payer avant le 15 avril 2026.',
        },
      ],
    });
  });

  it('drops a standard clause and keeps a payment and a concrete action', () => {
    const raw = [
      '1 | a_noter | Pénalité de retard : trois fois le taux d’intérêt.',
      '1 | a_noter | Garantie légale de conformité de deux ans.',
      '1 | urgente | Reste à payer 320 euros avant le 15 octobre',
      '1 | a_noter | Renouveler l’attestation',
    ].join('\n');

    expect(parseReadingAlertes(raw, new Set([1]))).toEqual({
      replace: true,
      alertes: [
        {
          page: 1,
          priority: 'urgente',
          dueOn: null,
          message: 'Reste à payer 320 euros avant le 15 octobre',
        },
        {
          page: 1,
          priority: 'a_noter',
          dueOn: null,
          message: 'Renouveler l’attestation',
        },
      ],
    });
  });

  it('orders a nearer deadline first and drops an impossible date', () => {
    const raw = [
      '1 | urgente | 2026-12-05 | Reste à payer 120 euros avant le 5 décembre',
      '1 | urgente | 2026-13-01 | Reste à payer 10 euros',
      '2 | urgente | 2026-11-20 | Reste à payer 45 euros avant le 20 novembre',
      '1 | a_noter | Renouveler l’attestation',
    ].join('\n');

    expect(parseReadingAlertes(raw, pages)).toEqual({
      replace: true,
      alertes: [
        {
          page: 2,
          priority: 'urgente',
          dueOn: '2026-11-20',
          message: 'Reste à payer 45 euros avant le 20 novembre',
        },
        {
          page: 1,
          priority: 'urgente',
          dueOn: '2026-12-05',
          message: 'Reste à payer 120 euros avant le 5 décembre',
        },
        {
          page: 1,
          priority: 'urgente',
          dueOn: null,
          message: 'Reste à payer 10 euros',
        },
      ],
    });
  });

  it('does not replace when the model writes prose instead of lines', () => {
    expect(
      parseReadingAlertes('Je vois une échéance au 15 avril.', pages),
    ).toEqual({ replace: false });
  });
});
