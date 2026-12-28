/**
 * Informations légales de l'éditeur.
 *
 * Ces valeurs sont obligatoires (LCEN art. 6-III) : tant qu'une valeur est vide,
 * les pages légales affichent un bandeau d'avertissement et ne doivent pas être
 * considérées comme conformes. Renseigner ici, puis redéployer.
 */
export const LEGAL_ENTITY = {
  /** Raison sociale exacte (ex. « TAKA INSIDE »). */
  name: '',
  /** Forme juridique (ex. « association loi 1901 », « SASU »). */
  legalForm: '',
  /** Numéro SIRET (14 chiffres) ou RCS. */
  registration: '',
  /** Adresse complète du siège social. */
  address: '',
  /** Nom et prénom du directeur de la publication. */
  publicationDirector: '',
  /** Contact de support affiché sur le site. */
  contactEmail: 'contact@solid-eat.com',
  /** Médiateur de la consommation (obligatoire en B2C). */
  mediator: '',
};

export const LEGAL_UPDATED_AT = '28 décembre 2026';

export function missingLegalFields(): string[] {
  const labels: Record<string, string> = {
    name: 'raison sociale',
    legalForm: 'forme juridique',
    registration: 'SIRET / RCS',
    address: 'adresse du siège',
    publicationDirector: 'directeur de la publication',
    mediator: 'médiateur de la consommation',
  };
  return Object.entries(LEGAL_ENTITY)
    .filter(([k, v]) => k in labels && !String(v).trim())
    .map(([k]) => labels[k]);
}
