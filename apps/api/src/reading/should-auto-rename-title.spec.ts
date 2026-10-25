import { shouldAutoRenameTitle } from './should-auto-rename-title';

describe('shouldAutoRenameTitle', () => {
  it('is true when title still equals the original filename', () => {
    expect(
      shouldAutoRenameTitle('scan-2026.pdf', 'scan-2026.pdf'),
    ).toBe(true);
    expect(
      shouldAutoRenameTitle('avis.pdf', 'folder/avis.pdf'),
    ).toBe(true);
  });

  it('is true for hash-like or UUID titles', () => {
    expect(
      shouldAutoRenameTitle(
        'P3UNTD566AFB9B6CE31A0B2C4D5E6F7890AB',
        'doc.pdf',
      ),
    ).toBe(true);
    expect(
      shouldAutoRenameTitle(
        'a1b2c3d4-e5f6-7890-abcd-ef1234567890.pdf',
        'other.pdf',
      ),
    ).toBe(true);
  });

  it('is false when the user already chose a human title', () => {
    expect(
      shouldAutoRenameTitle('Facture EDF mars 2025', 'scan-hash.pdf'),
    ).toBe(false);
    expect(
      shouldAutoRenameTitle('Attestation CAF', 'attestation.pdf'),
    ).toBe(false);
  });
});
