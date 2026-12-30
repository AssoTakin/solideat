/**
 * Informations légales de l'éditeur.
 *
 * Ces valeurs sont obligatoires (LCEN art. 6-III) : tant qu'une valeur est vide,
 * les pages légales affichent un bandeau d'avertissement et ne doivent pas être
 * considérées comme conformes. Renseigner ici, puis redéployer.
 *
 * Décision d'entité (2026-12-30) : SOLID'EAT est porté par l'association TAKA INSIDE
 * au lancement — pas de société créée avant le seuil de bascule documenté dans
 * `docs/pm/ENTITE_JURIDIQUE_LANCEMENT.md`. Les valeurs ci-dessous doivent rester
 * identiques à celles du compte Stripe plateforme (acct_1L5u5cEKzPeYzUoc) : toute
 * divergence entre mentions légales et profil Stripe déclenche une revue de risque.
 */
export const LEGAL_ENTITY = {
  /** Raison sociale exacte (ex. « TAKA INSIDE »). */
  name: 'TAKA INSIDE',
  /** Forme juridique (ex. « association loi 1901 », « SASU »). */
  legalForm: 'Association déclarée (loi du 1er juillet 1901), à but non lucratif',
  /** Numéro SIRET (14 chiffres) ou RCS. */
  registration: 'SIRET 914 156 666 00010 — RNA W133035692',
  /**
   * Adresse complète du siège social.
   * Siège statutaire (statuts du 02/03/2024, récépissé préfectoral du 17/05/2024).
   * Attention : la base SIRENE n'a pas encore été mise à jour et affiche encore
   * l'ancien siège (51 avenue André Zénatti) — cf. `docs/pm/ENTITE_JURIDIQUE_LANCEMENT.md`.
   */
  address: '1 boulevard de la Pérouse, 13008 Marseille, France',
  /** Nom et prénom du directeur de la publication. */
  publicationDirector: 'Samuel DOKPONOU, Président de l\'association TAKA INSIDE',
  /** Contact de support affiché sur le site. */
  contactEmail: 'contact@solid-eat.com',
  /** Médiateur de la consommation (obligatoire en B2C). */
  mediator: '',
};

/**
 * Rattachement de la marque à la personne morale.
 * Affiché en tête des mentions légales : sans cette phrase, un utilisateur (ou un
 * examinateur Stripe) voit « SOLID'EAT » partout et une entité « TAKA INSIDE »
 * nulle part, et conclut à un éditeur non identifiable.
 */
export const LEGAL_BRAND_NOTE =
  "SOLID'EAT est le nom de la plateforme éditée et exploitée par l'association TAKA INSIDE, " +
  "association déclarée à but non lucratif. SOLID'EAT n'est pas une personne morale distincte : " +
  "l'ensemble des engagements pris sur la plateforme le sont par l'association.";

export const LEGAL_UPDATED_AT = '30 décembre 2026';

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
