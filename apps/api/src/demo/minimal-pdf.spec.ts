import { buildDemoPdf, buildMinimalPdf } from './minimal-pdf';

describe('buildDemoPdf', () => {
  it('returns a multipage-capable PDF with margins and accents', () => {
    const { pdf, pageTexts } = buildDemoPdf({
      letterhead: ['SCI LILAS', '14 place Bellecour — 69002 Lyon'],
      title: 'Contrat de location vide',
      meta: ['Locataire : Camille Martin'],
      sections: [
        {
          heading: 'Article 1',
          paragraphs: [
            'Le bailleur donne à bail au locataire un appartement situé au 12 rue des Lilas, 69003 Lyon, pour un loyer de 820 € charges comprises. Le préavis est de trois mois.',
            'La durée du bail est de trois ans à compter du 1er septembre 2024, renouvelable par tacite reconduction selon l’indice IRL.',
          ],
        },
      ],
      footer: 'SCI Lilas — démo',
    });
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdf.includes(Buffer.from('%%EOF', 'latin1'))).toBe(true);
    expect(pageTexts.length).toBeGreaterThanOrEqual(1);
    expect(pageTexts[0]).toContain('Camille');
    expect(pageTexts[0]).toContain('Lilas');
  });

  it('buildMinimalPdf stays compatible', () => {
    const pdf = buildMinimalPdf(['Titre', 'Corps du document']);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  });
});
