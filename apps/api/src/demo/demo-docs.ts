import type { DemoPdfContent } from './minimal-pdf';

export type SeedDoc = {
  title: string;
  filename: string;
  folder: 'logement' | 'sante' | 'admin' | null;
  pdf: DemoPdfContent;
  notice: {
    type: string;
    summary: string;
    facts: { label: string; value: string; page: number }[];
  };
  favori?: boolean;
  opened?: boolean;
  alerte?: {
    message: string;
    priority: 'a_noter' | 'urgente';
    page: number;
    dueOn?: string;
  };
  rangementPath?: string[];
};

/** Catalogue démo Camille Martin — documents administratifs FR réalistes. */
export const DEMO_DOCS: SeedDoc[] = [
  {
    title: 'Bail de location — 12 rue des Lilas',
    filename: 'bail-lilas.pdf',
    folder: 'logement',
    favori: true,
    opened: true,
    pdf: {
      letterhead: [
        'SCI LILAS IMMOBILIER',
        '14 place Bellecour — 69002 Lyon',
        'Tél. 04 78 00 00 00 — contact@sci-lilas.fr',
      ],
      title: 'Contrat de location vide',
      meta: [
        'Référence : BAI-2024-0912',
        'Date de signature : 28 août 2024',
        'Locataire : Camille Martin, née le 14/03/1992',
        'Logement : 12 rue des Lilas, appartement T2, 69003 Lyon',
      ],
      sections: [
        {
          heading: 'Article 1 — Objet',
          paragraphs: [
            'Le bailleur donne à bail au locataire, qui accepte, les locaux à usage d’habitation situés au 12 rue des Lilas, 69003 Lyon, consistant en un appartement de type T2 d’une surface habitable de 48 m², comprenant une pièce principale, une cuisine, une salle d’eau et un WC.',
          ],
        },
        {
          heading: 'Article 2 — Durée et loyer',
          paragraphs: [
            'Le présent bail est consenti pour une durée de trois ans à compter du 1er septembre 2024, renouvelable par tacite reconduction. Le loyer mensuel est fixé à huit cent vingt euros (820,00 €) charges comprises. Un dépôt de garantie d’un mois de loyer hors charges, soit 780,00 €, est versé à la signature.',
          ],
        },
        {
          heading: 'Article 3 — Charges et provisions',
          paragraphs: [
            'Les charges récupérables sont provisionnées à quarante euros (40,00 €) par mois. Une régularisation annuelle est établie sur la base des dépenses réelles de l’immeuble. Le locataire peut consulter les pièces justificatives sur demande écrite.',
          ],
        },
        {
          heading: 'Article 5 — Obligations du locataire',
          paragraphs: [
            'Le locataire s’oblige à occuper paisiblement les lieux, à en faire un usage conforme à leur destination d’habitation, à souscrire une assurance multirisque habitation et à en justifier chaque année auprès du bailleur. Toute sous-location totale est interdite sans accord écrit préalable.',
          ],
        },
        {
          heading: 'Article 8 — Préavis',
          paragraphs: [
            'Le locataire qui souhaite mettre fin au bail doit respecter un préavis de trois mois, notifié par lettre recommandée avec avis de réception ou acte d’huissier. Le préavis court à compter du jour de la réception de la notification.',
          ],
        },
        {
          heading: 'Article 10 — Travaux et entretien',
          paragraphs: [
            'Les réparations locatives prévues par le décret du 26 août 1987 restent à la charge du locataire. Les travaux d’amélioration décidés par le bailleur font l’objet d’une information préalable. En cas d’urgence (fuite d’eau, panne de chauffage), le locataire avise sans délai le bailleur.',
          ],
        },
        {
          heading: 'Article 12 — Révision du loyer',
          paragraphs: [
            'Le loyer pourra être révisé chaque année à la date anniversaire du contrat, selon la variation de l’indice de référence des loyers (IRL) publié par l’INSEE pour le trimestre de référence correspondant. À défaut d’application dans l’année, la révision n’est pas rétroactive au-delà d’un an.',
          ],
        },
        {
          heading: 'Article 15 — Clause résolutoire',
          paragraphs: [
            'À défaut de paiement du loyer ou des charges aux termes convenus, et deux mois après un commandement de payer demeuré infructueux, le présent bail sera résilié de plein droit si bon semble au bailleur, sans préjudice des dommages et intérêts.',
          ],
        },
      ],
      footer: 'SCI Lilas Immobilier — Bail BAI-2024-0912',
    },
    notice: {
      type: 'Bail',
      summary:
        'Bail de location T2 à Lyon pour Camille Martin. Loyer 820 € CC, dépôt d’un mois, préavis de trois mois.',
      facts: [
        { label: 'Loyer', value: '820 € CC', page: 1 },
        { label: 'Adresse', value: '12 rue des Lilas, Lyon', page: 1 },
        { label: 'Préavis', value: '3 mois', page: 2 },
      ],
    },
    alerte: {
      message: 'Révision de loyer possible à la date anniversaire du bail.',
      priority: 'a_noter',
      page: 2,
    },
  },
  {
    title: 'Quittance de loyer — octobre 2026',
    filename: 'quittance-octobre-2026.pdf',
    folder: 'logement',
    opened: true,
    pdf: {
      letterhead: ['SCI LILAS IMMOBILIER', '14 place Bellecour — 69002 Lyon'],
      title: 'Quittance de loyer',
      meta: [
        'Période : 1er octobre 2026 — 31 octobre 2026',
        'Locataire : Camille Martin',
        'Adresse louée : 12 rue des Lilas, 69003 Lyon',
      ],
      sections: [
        {
          paragraphs: [
            'Je soussignée, SCI Lilas Immobilier, propriétaire du logement désigné ci-dessus, reconnaît avoir reçu de Camille Martin la somme de huit cent vingt euros (820,00 €), au titre du loyer et des charges pour la période indiquée.',
            'Mode de paiement : virement reçu le 3 octobre 2026.',
            'La présente quittance annule tous les reçus qui auraient pu être établis précédemment pour la même période.',
          ],
        },
      ],
      footer: 'SCI Lilas Immobilier — Quittance octobre 2026',
    },
    notice: {
      type: 'Quittance',
      summary: 'Quittance d’octobre 2026 pour 820 €, payée le 3 octobre.',
      facts: [
        { label: 'Période', value: 'octobre 2026', page: 1 },
        { label: 'Montant', value: '820 €', page: 1 },
      ],
    },
  },
  {
    title: 'État des lieux d’entrée',
    filename: 'etat-lieux-entree.pdf',
    folder: 'logement',
    opened: true,
    pdf: {
      letterhead: ['SCI LILAS IMMOBILIER', 'Agence Bellecour'],
      title: 'État des lieux d’entrée',
      meta: [
        'Date : 1er septembre 2024',
        'Locataire : Camille Martin',
        'Logement : 12 rue des Lilas, 69003 Lyon',
      ],
      sections: [
        {
          heading: 'Pièce principale',
          paragraphs: [
            'Peintures en bon état, sol stratifié sans rayure apparente, menuiseries fonctionnelles. Compteur électrique relevé à 12 458 kWh. Clés remises : 2 jeux.',
          ],
        },
        {
          heading: 'Cuisine et salle d’eau',
          paragraphs: [
            'Électroménager fourni (plaques, hotte) en état de marche. Joints de douche sains. Aucune humidité constatée au jour de l’entrée dans les lieux.',
          ],
        },
      ],
      footer: 'État des lieux d’entrée — Camille Martin',
    },
    notice: {
      type: 'État des lieux',
      summary:
        'État des lieux d’entrée du 1er septembre 2024, logement en bon état, 2 jeux de clés.',
      facts: [
        { label: 'Date', value: '01/09/2024', page: 1 },
        { label: 'Compteur', value: '12 458 kWh', page: 1 },
      ],
    },
  },
  {
    title: 'Attestation de droits — Harmonie Mutuelle',
    filename: 'mutuelle-harmonie.pdf',
    folder: 'sante',
    opened: true,
    pdf: {
      letterhead: [
        'HARMONIE MUTUELLE',
        'Service adhérents — 143 rue Blomet, 75015 Paris',
        'www.harmonie-mutuelle.fr',
      ],
      title: 'Attestation de droits',
      meta: [
        'Adhérent : Camille Martin',
        'N° adhérent : HM-449201',
        'Contrat : Responsable + Option 2',
        'Période de validité : 01/01/2026 — 31/12/2026',
      ],
      sections: [
        {
          paragraphs: [
            'Nous certifions que la personne désignée ci-dessus bénéficie, pour la période indiquée, d’une couverture complémentaire santé conforme au contrat Responsable avec option 2. La télétransmission avec la carte Vitale est active.',
            'Cette attestation peut être présentée à tout professionnel de santé ou établissement pour justifier des droits ouverts. Elle ne dispense pas du règlement éventuel du ticket modérateur selon les garanties souscrites.',
            'Pour toute question : 09 69 39 39 39 (appel non surtaxé) ou espace adhérent en ligne.',
          ],
        },
      ],
      footer: 'Harmonie Mutuelle — HM-449201',
    },
    notice: {
      type: 'Mutuelle',
      summary:
        'Attestation Harmonie Mutuelle valide jusqu’au 31 décembre 2026, option 2.',
      facts: [
        { label: 'Échéance', value: '31/12/2026', page: 1 },
        { label: 'Adhérent', value: 'HM-449201', page: 1 },
      ],
    },
    alerte: {
      message: 'Renouvellement de la mutuelle à prévoir avant le 31/12/2026.',
      priority: 'urgente',
      page: 1,
      dueOn: '2026-12-15',
    },
  },
  {
    title: 'Compte-rendu médical — Dr Lefèvre',
    filename: 'cr-medical-lefevre.pdf',
    folder: 'sante',
    opened: false,
    pdf: {
      letterhead: [
        'Cabinet médical des Tilleuls',
        'Dr Anne Lefèvre — Médecine générale',
        '3 avenue Jean Jaurès, 69007 Lyon — RPPS 10003123456',
      ],
      title: 'Compte-rendu de consultation',
      meta: [
        'Patient : Camille Martin',
        'Date : 12 septembre 2026',
        'Motif : suivi annuel',
      ],
      sections: [
        {
          heading: 'Examen clinique',
          paragraphs: [
            'Tension artérielle 12/7, poids stable, examen cardio-pulmonaire sans particularité. Pas de plainte fonctionnelle majeure. Mode de vie : activité physique régulière, pas de tabac.',
          ],
        },
        {
          heading: 'Conduite à tenir',
          paragraphs: [
            'Bilan sanguin prescrit (NFS, glycémie, bilan lipidique, TSH). Prochain rendez-vous suggéré dans douze mois, ou plus tôt si symptômes. Ordonnance remise ce jour.',
          ],
        },
      ],
      footer: 'Dr Anne Lefèvre — Confidentiel',
    },
    notice: {
      type: 'Santé',
      summary:
        'Consultation du 12 septembre 2026 chez le Dr Lefèvre, bilans sanguins prescrits.',
      facts: [
        { label: 'Date', value: '12/09/2026', page: 1 },
        { label: 'Médecin', value: 'Dr Lefèvre', page: 1 },
      ],
    },
  },
  {
    title: 'Ordonnance bilans sanguins',
    filename: 'ordonnance-bilans.pdf',
    folder: 'sante',
    opened: false,
    pdf: {
      letterhead: [
        'Dr Anne Lefèvre — Médecine générale',
        '3 avenue Jean Jaurès, 69007 Lyon',
      ],
      title: 'Ordonnance',
      meta: ['Patient : Camille Martin', 'Date : 12 septembre 2026'],
      sections: [
        {
          paragraphs: [
            'Je soussignée prescrit à Camille Martin les examens de laboratoire suivants : numération formule sanguine, glycémie à jeun, bilan lipidique complet, TSH.',
            'À réaliser à jeun dans un laboratoire de biologie médicale. Résultats à transmettre au cabinet.',
          ],
        },
      ],
      footer: 'Ordonnance — Dr Lefèvre',
    },
    notice: {
      type: 'Ordonnance',
      summary:
        'Ordonnance du 12 septembre 2026 pour bilans sanguins (NFS, glycémie, lipides, TSH).',
      facts: [{ label: 'Date', value: '12/09/2026', page: 1 }],
    },
  },
  {
    title: 'Avis d’impôt sur le revenu 2026',
    filename: 'avis-impot-2026.pdf',
    folder: 'admin',
    opened: true,
    pdf: {
      letterhead: [
        'DIRECTION GÉNÉRALE DES FINANCES PUBLIQUES',
        'Centre des impôts des particuliers — Lyon 3e',
      ],
      title: 'Avis d’impôt sur les revenus 2025',
      meta: [
        'Déclarant : Camille Martin',
        'Numéro fiscal : 19 32 145 678 901',
        'Avis établi en 2026',
      ],
      sections: [
        {
          heading: 'Synthèse',
          paragraphs: [
            'Revenu fiscal de référence : 28 400 €. Impôt sur le revenu net : 1 246 €. Le prélèvement à la source déjà opéré couvre l’intégralité de l’impôt dû. Reste à payer : 0 €.',
          ],
        },
        {
          heading: 'Informations',
          paragraphs: [
            'Conservez cet avis : il peut être demandé pour une aide au logement, un dossier de prêt ou une demande administrative. En cas de question, connectez-vous à votre espace particulier sur impots.gouv.fr.',
          ],
        },
      ],
      footer: 'DGFiP — Avis d’impôt 2026',
    },
    notice: {
      type: 'Impôt',
      summary:
        'Avis d’impôt 2026 : RFR 28 400 €, impôt net 1 246 € déjà prélevé.',
      facts: [
        { label: 'RFR', value: '28 400 €', page: 1 },
        { label: 'Impôt net', value: '1 246 €', page: 1 },
      ],
    },
  },
  {
    title: 'RIB — Crédit Mutuel',
    filename: 'rib-credit-mutuel.pdf',
    folder: 'admin',
    favori: true,
    opened: true,
    pdf: {
      letterhead: [
        'Crédit Mutuel',
        'Agence Lyon Part-Dieu — 10 boulevard Vivier Merle, 69003 Lyon',
      ],
      title: 'Relevé d’identité bancaire',
      meta: ['Titulaire : Camille Martin', 'Compte courant'],
      sections: [
        {
          paragraphs: [
            'IBAN : FR76 1027 8060 1300 0205 7010 125',
            'BIC : CMCIFR2A',
            'Domiciliation : Crédit Mutuel — Lyon Part-Dieu',
            'Ce document peut être remis à tout organisme pour mettre en place un virement ou un prélèvement. Il ne constitue pas une autorisation de prélèvement.',
          ],
        },
      ],
      footer: 'Crédit Mutuel — RIB Camille Martin',
    },
    notice: {
      type: 'RIB',
      summary: 'RIB Crédit Mutuel au nom de Camille Martin.',
      facts: [{ label: 'Banque', value: 'Crédit Mutuel', page: 1 }],
    },
  },
  {
    title: 'Facture EDF — septembre 2026',
    filename: 'facture-edf-sept-2026.pdf',
    folder: null,
    opened: false,
    rangementPath: ['Logement'],
    pdf: {
      letterhead: [
        'EDF — Service clients',
        'TSA 21916 — 90219 Dijon Cedex',
        'www.edf.fr',
      ],
      title: 'Facture d’électricité',
      meta: [
        'Client : Camille Martin',
        'Adresse de fourniture : 12 rue des Lilas, 69003 Lyon',
        'Période : 01/09/2026 — 30/09/2026',
        'N° facture : FAC-EDF-2026-09-88421',
      ],
      sections: [
        {
          heading: 'Montant à payer',
          paragraphs: [
            'Montant TTC : 67,42 €. Date limite de paiement : 20 octobre 2026. Un prélèvement automatique est enregistré sur votre compte ; aucun autre paiement n’est nécessaire si le prélèvement aboutit.',
          ],
        },
        {
          heading: 'Détail de consommation',
          paragraphs: [
            'Consommation période : 182 kWh (compteur Linky n° 0219 8765 4321). Index précédent : 12 450 kWh. Index actuel : 12 632 kWh. Puissance souscrite : 6 kVA. Option tarifaire : Tarif Bleu Base.',
          ],
        },
        {
          heading: 'Répartition du montant',
          paragraphs: [
            'Électricité (fourniture) : 38,20 € HT. Abonnement : 12,45 € HT. Taxes et contributions (CSPE, CTA, TVA) : 16,77 €. Total TTC : 67,42 €.',
          ],
        },
        {
          heading: 'Informations utiles',
          paragraphs: [
            'Pour suivre votre consommation ou modifier votre contrat : espace client EDF ou application EDF & Moi. En cas de difficulté de paiement, contactez le service clients avant l’échéance. Médiateur national de l’énergie : www.energie-mediateur.fr.',
          ],
        },
      ],
      footer: 'EDF — FAC-EDF-2026-09-88421',
    },
    notice: {
      type: 'Facture',
      summary:
        'Facture EDF de septembre 2026 pour 67,42 €, échéance le 20 octobre.',
      facts: [
        { label: 'Montant', value: '67,42 €', page: 1 },
        { label: 'Échéance', value: '20/10/2026', page: 1 },
      ],
    },
    alerte: {
      message: 'Paiement EDF à vérifier avant le 20/10/2026.',
      priority: 'urgente',
      page: 1,
      dueOn: '2026-10-20',
    },
  },
  {
    title: 'Facture eau — Métropole de Lyon',
    filename: 'facture-eau-lyon.pdf',
    folder: 'logement',
    opened: true,
    pdf: {
      letterhead: ['Eau du Grand Lyon', 'Métropole de Lyon — Facturation'],
      title: 'Facture d’eau potable',
      meta: [
        'Abonné : Camille Martin',
        'Période : juillet — septembre 2026',
        'N° facture : EGL-2026-T3-5520',
      ],
      sections: [
        {
          paragraphs: [
            'Consommation : 18 m³. Montant TTC : 41,20 €. Prélèvement prévu le 5 novembre 2026. En cas de difficulté de paiement, contactez le service clients avant l’échéance.',
          ],
        },
      ],
      footer: 'Eau du Grand Lyon — EGL-2026-T3-5520',
    },
    notice: {
      type: 'Facture',
      summary: 'Facture d’eau T3 2026 : 41,20 €, prélèvement le 5 novembre.',
      facts: [
        { label: 'Montant', value: '41,20 €', page: 1 },
        { label: 'Volume', value: '18 m³', page: 1 },
      ],
    },
  },
  {
    title: 'Attestation d’assurance habitation',
    filename: 'assurance-habitation.pdf',
    folder: 'logement',
    opened: true,
    pdf: {
      letterhead: [
        'MAIF — Sociétaire',
        '200 avenue Salvador Allende, 79000 Niort',
      ],
      title: 'Attestation d’assurance multirisque habitation',
      meta: [
        'Sociétaire : Camille Martin',
        'Contrat n° : 4582190',
        'Risque : 12 rue des Lilas, 69003 Lyon',
        'Période de garantie : 01/09/2026 — 31/08/2027',
      ],
      sections: [
        {
          paragraphs: [
            'Nous attestons que le sociétaire désigné est garanti pour les risques locatifs et la responsabilité civile habitation au titre du contrat ci-dessus, pour le logement indiqué, pendant la période de garantie.',
            'Cette attestation est délivrée pour servir et valoir ce que de droit, notamment auprès du bailleur.',
          ],
        },
      ],
      footer: 'MAIF — Contrat 4582190',
    },
    notice: {
      type: 'Assurance',
      summary:
        'Attestation MAIF habitation valable jusqu’au 31 août 2027 pour le logement Lilas.',
      facts: [
        { label: 'Contrat', value: '4582190', page: 1 },
        { label: 'Fin', value: '31/08/2027', page: 1 },
      ],
    },
  },
  {
    title: 'Bulletin de salaire — septembre 2026',
    filename: 'bulletin-sept-2026.pdf',
    folder: 'admin',
    opened: false,
    pdf: {
      letterhead: [
        'NovaTech SAS',
        '22 rue de la République, 69002 Lyon — SIRET 812 345 678 00012',
      ],
      title: 'Bulletin de paie',
      meta: [
        'Salarié : Camille Martin',
        'Matricule : NT-204',
        'Période : septembre 2026',
        'Emploi : Chargée de projet',
      ],
      sections: [
        {
          heading: 'Rémunération',
          paragraphs: [
            'Salaire brut : 2 850,00 €. Cotisations salariales : 622,40 €. Net à payer avant impôt : 2 227,60 €. Impôt sur le revenu prélevé à la source : 84,00 €. Net payé : 2 143,60 €.',
          ],
        },
        {
          heading: 'Congés',
          paragraphs: [
            'Solde de congés payés au 30/09/2026 : 11,5 jours. Cumul heures supplémentaires : néant ce mois-ci.',
          ],
        },
      ],
      footer: 'NovaTech SAS — Bulletin septembre 2026 — Document confidentiel',
    },
    notice: {
      type: 'Bulletin',
      summary:
        'Bulletin de septembre 2026 chez NovaTech : net payé 2 143,60 € après PAS.',
      facts: [
        { label: 'Net payé', value: '2 143,60 €', page: 1 },
        { label: 'Employeur', value: 'NovaTech SAS', page: 1 },
      ],
    },
  },
  {
    title: 'Courrier CAF — aide au logement',
    filename: 'courrier-caf-apl.pdf',
    folder: null,
    opened: false,
    rangementPath: ['Admin'],
    pdf: {
      letterhead: [
        'Caisse d’Allocations Familiales du Rhône',
        '299 rue de Créqui — 69431 Lyon Cedex 03',
      ],
      title: 'Notification de droit — Aide personnelle au logement',
      meta: [
        'Allocataire : Camille Martin',
        'N° allocataire : 1847291',
        'Date : 2 octobre 2026',
      ],
      sections: [
        {
          paragraphs: [
            'Madame, Monsieur, nous vous informons que votre droit à l’aide personnelle au logement (APL) est maintenu pour la période octobre — décembre 2026, sur la base des ressources déclarées et du loyer de votre résidence principale au 12 rue des Lilas.',
            'Montant mensuel estimé : 186,00 €, versé autour du 5 de chaque mois. Tout changement de situation (déménagement, revenus) doit être signalé sous huit jours.',
          ],
        },
      ],
      footer: 'CAF du Rhône — 1847291',
    },
    notice: {
      type: 'CAF',
      summary:
        'Notification CAF : APL maintenue à 186 € / mois pour oct.–déc. 2026.',
      facts: [
        { label: 'APL', value: '186 € / mois', page: 1 },
        { label: 'Allocataire', value: '1847291', page: 1 },
      ],
    },
    alerte: {
      message: 'Signaler tout changement de situation à la CAF sous 8 jours.',
      priority: 'a_noter',
      page: 1,
    },
  },
  {
    title: 'Attestation employeur — NovaTech',
    filename: 'attestation-employeur.pdf',
    folder: 'admin',
    favori: true,
    opened: true,
    pdf: {
      letterhead: [
        'NovaTech SAS',
        '8 rue de la République — 69001 Lyon',
        'SIRET 812 345 678 00019 — RCS Lyon',
      ],
      title: 'Attestation d’emploi',
      meta: [
        'Destinataire : Camille Martin',
        'Date : 15 septembre 2026',
        'Objet : Justificatif de situation professionnelle',
      ],
      sections: [
        {
          paragraphs: [
            'Nous soussignés, NovaTech SAS, certifions que Madame Camille Martin, née le 14 mars 1992, est employée dans notre société en qualité de Chargée de projet depuis le 3 janvier 2022, sous contrat à durée indéterminée à temps plein.',
            'Sa rémunération brute mensuelle s’élève actuellement à deux mille huit cent cinquante euros (2 850,00 €). La présente attestation est délivrée pour servir et valoir ce que de droit, notamment dans le cadre d’une demande de location ou d’un dossier administratif.',
          ],
        },
        {
          heading: 'Signature',
          paragraphs: [
            'Fait à Lyon, le 15 septembre 2026. Pour la direction des ressources humaines — Léa Moreau, Responsable RH.',
          ],
        },
      ],
      footer: 'NovaTech SAS — Attestation d’emploi',
    },
    notice: {
      type: 'Attestation',
      summary:
        'Attestation employeur NovaTech : CDI depuis janvier 2022, brut 2 850 €.',
      facts: [
        { label: 'Contrat', value: 'CDI depuis 03/01/2022', page: 1 },
        { label: 'Brut', value: '2 850 €', page: 1 },
      ],
    },
  },
  {
    title: 'Justificatif de domicile — quittance récente',
    filename: 'justificatif-domicile.pdf',
    folder: null,
    opened: false,
    rangementPath: ['Logement'],
    pdf: {
      letterhead: ['SCI LILAS IMMOBILIER', '14 place Bellecour — 69002 Lyon'],
      title: 'Attestation de domicile',
      meta: [
        'Locataire : Camille Martin',
        'Date : 5 octobre 2026',
        'Référence bail : BAI-2024-0912',
      ],
      sections: [
        {
          paragraphs: [
            'La SCI Lilas Immobilier atteste que Madame Camille Martin réside à titre de locataire principale au 12 rue des Lilas, appartement T2, 69003 Lyon, depuis le 1er septembre 2024, en vertu du bail référencé ci-dessus.',
            'Cette attestation peut être produite auprès de tout organisme administratif ou bancaire comme justificatif de domicile. Elle est valable trois mois à compter de sa date d’émission.',
          ],
        },
      ],
      footer: 'SCI Lilas Immobilier — Attestation de domicile',
    },
    notice: {
      type: 'Justificatif',
      summary:
        'Attestation de domicile SCI Lilas pour le T2 rue des Lilas, valable 3 mois.',
      facts: [
        { label: 'Adresse', value: '12 rue des Lilas, Lyon', page: 1 },
        { label: 'Validité', value: '3 mois', page: 1 },
      ],
    },
  },
  {
    title: 'Proposition Harmonie Mutuelle 2027',
    filename: 'proposition-harmonie-2027.pdf',
    folder: 'sante',
    favori: true,
    opened: true,
    pdf: {
      letterhead: [
        'HARMONIE MUTUELLE',
        'Service devis — 143 rue Blomet, 75015 Paris',
        'www.harmonie-mutuelle.fr',
      ],
      title: 'Proposition de complémentaire santé 2027',
      meta: [
        'Destinataire : Camille Martin',
        'N° adhérent actuel : HM-449201',
        'Formule : Responsable + Option 2',
        'Date du devis : 8 octobre 2026',
        'Validité du devis : 60 jours',
      ],
      sections: [
        {
          heading: 'Cotisation',
          paragraphs: [
            'Cotisation mensuelle proposée : soixante-dix-huit euros (78,00 €) par mois, prélevée le 5 de chaque mois. Cotisation annuelle indiquée : 936,00 €.',
          ],
        },
        {
          heading: 'Garanties principales',
          paragraphs: [
            'Optique : forfait verres et monture de deux cent cinquante euros (250 €) par an, renouvelable tous les deux ans hors enfants. Dentaire : remboursement à hauteur de 200 % de la base de remboursement (BR) pour les soins et prothèses courants. Consultations médecins : 100 % BR + forfait dépassements selon grille Option 2.',
          ],
        },
        {
          heading: 'Conditions',
          paragraphs: [
            'Souscription possible jusqu’au 15 décembre 2026 pour une prise d’effet au 1er janvier 2027. Les garanties remplacent le contrat en cours à cette date. Ce devis n’engage pas Harmonie Mutuelle au-delà de sa durée de validité.',
          ],
        },
      ],
      footer: 'Harmonie Mutuelle — Proposition 2027 — HM-449201',
    },
    notice: {
      type: 'Mutuelle',
      summary:
        'Proposition Harmonie 2027 : 78 € / mois, optique 250 € / an, dentaire 200 % BR.',
      facts: [
        { label: 'Cotisation', value: '78 € / mois', page: 1 },
        { label: 'Optique', value: '250 € / an', page: 1 },
        { label: 'Dentaire', value: '200 % BR', page: 1 },
      ],
    },
  },
  {
    title: 'Proposition Alan Santé 2027',
    filename: 'proposition-alan-2027.pdf',
    folder: 'sante',
    opened: true,
    pdf: {
      letterhead: [
        'Alan — Assurance santé',
        '117 Quai de Valmy — 75010 Paris',
        'www.alan.com',
      ],
      title: 'Proposition de complémentaire santé 2027',
      meta: [
        'Destinataire : Camille Martin',
        'Référence devis : ALN-2027-CM-8841',
        'Formule : Essentiel+',
        'Date du devis : 10 octobre 2026',
        'Validité du devis : 45 jours',
      ],
      sections: [
        {
          heading: 'Cotisation',
          paragraphs: [
            'Cotisation mensuelle proposée : soixante-cinq euros (65,00 €) par mois, prélevée le 1er de chaque mois. Cotisation annuelle indiquée : 780,00 €.',
          ],
        },
        {
          heading: 'Garanties principales',
          paragraphs: [
            'Optique : forfait verres et monture de cent cinquante euros (150 €) par an. Dentaire : remboursement à hauteur de 150 % de la base de remboursement (BR) pour les soins et prothèses courants. Consultations médecins : 100 % BR, téléconsultation illimitée incluse.',
          ],
        },
        {
          heading: 'Conditions',
          paragraphs: [
            'Adhésion en ligne possible jusqu’au 20 décembre 2026 pour une prise d’effet au 1er janvier 2027. Aucun questionnaire médical. Ce devis est valable 45 jours à compter de sa date d’émission.',
          ],
        },
      ],
      footer: 'Alan — Proposition 2027 — ALN-2027-CM-8841',
    },
    notice: {
      type: 'Mutuelle',
      summary:
        'Proposition Alan 2027 : 65 € / mois, optique 150 € / an, dentaire 150 % BR.',
      facts: [
        { label: 'Cotisation', value: '65 € / mois', page: 1 },
        { label: 'Optique', value: '150 € / an', page: 1 },
        { label: 'Dentaire', value: '150 % BR', page: 1 },
      ],
    },
  },
];
