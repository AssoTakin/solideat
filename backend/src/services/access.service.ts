/**
 * Module de droits d'accès — offre de lancement 2027 (variante C).
 *
 * Source de vérité unique pour :
 *  - le droit de publier / vendre un repas (plus jamais payant) ;
 *  - les quotas attachés au statut premium ;
 *  - la franchise de commission sur les 10 premiers repas vendus ;
 *  - la durée de la gratuité premium accordée à chaque membre.
 *
 * Voir docs/pm/OFFRE_LANCEMENT_2027.md et docs/pm/MODELE_ECONOMIQUE_2027.md.
 *
 * Règle de conception : tout service qui a besoin d'un droit passe par
 * `getEntitlements()`. Aucun `user.subscriptionType === 'FREE'` ne doit subsister
 * en dehors de ce module.
 */

/** Commission Solideat par repas, en centimes (1 €). */
export const COMMISSION_CENTS = 100;

/** Nombre de repas vendus sans commission (franchise de lancement). */
export const FRANCHISE_MEALS = 10;

/** Pourboire maximum proposé à l'acheteur, en centimes (3 €). */
export const MAX_TIP_CENTS = 300;

/**
 * Nombre de repas payants qu'un cuisinier peut vendre avant d'avoir finalisé son
 * KYC Stripe Connect. Au-delà, la publication de repas payants est bloquée.
 * Source de vérité unique : le contrôleur Stripe, la publication de repas et
 * l'interface lisent tous cette valeur, jamais un 3 codé en dur.
 */
export const PAID_MEALS_KYC_LIMIT = 3;

/** Repas payants encore autorisés avant blocage (jamais négatif). */
export function getPaidMealsBeforeBlock(soldCount: number): number {
  return Math.max(0, PAID_MEALS_KYC_LIMIT - soldCount);
}

/** Durée de la gratuité premium : 6 mois, prolongeable une fois de 6 mois. */
export const LAUNCH_GRANT_MONTHS = 6;
export const LAUNCH_GRANT_EXTENSION_MONTHS = 6;

/**
 * Date de fin de la gratuité pour les comptes qui n'ont pas encore de date
 * individuelle. Surchargeable par la variable d'environnement LAUNCH_GRANT_UNTIL.
 * Valeur par défaut : 6 mois après l'ouverture prévue (15/01/2027).
 */
export function getDefaultLaunchGrantUntil(): Date {
  const raw = process.env.LAUNCH_GRANT_UNTIL;
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return new Date('2027-07-15T00:00:00.000Z');
}

export interface EntitlementUser {
  subscriptionType?: string | null;
  launchGrantUntil?: Date | string | null;
  isFounder?: boolean | null;
  founderNumber?: number | null;
  mealsServed?: number | null;
}

export interface Entitlements {
  /** Accès aux fonctions premium (visibilité, filtres, incognito, etc.). */
  isPremium: boolean;
  /** Vrai pendant l'offre de lancement. */
  hasLaunchGrant: boolean;
  /** Vrai si l'utilisateur paie un abonnement Stripe (jamais requis pour vendre). */
  isSubscriber: boolean;
  /** Date de fin de la gratuité premium pour cet utilisateur. */
  launchGrantUntil: Date;
  /** Droit de publier un repas payant. Toujours vrai : la vente n'est jamais vendue. */
  canSellMeals: boolean;
  /** Repas proposables par semaine. */
  mealsPerWeek: number;
  /** Réservations par semaine. */
  reservationsPerWeek: number;
  /** Annulations autorisées par mois. */
  cancellationsPerMonth: number;
  /** Rayon de recherche en kilomètres. */
  radiusKm: number;
  /** Filtres avancés (note minimale, date de préparation). */
  canUseAdvancedFilters: boolean;
  /** Commission Solideat applicable au prochain repas vendu, en centimes. */
  commissionCents: number;
  /** Repas restants avant la fin de la franchise. */
  franchiseMealsRemaining: number;
  /** Membre Fondateur (badge permanent). */
  isFounder: boolean;
  /** Rang dans la cohorte fondatrice. */
  founderNumber: number | null;
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Détermine si la gratuité de lancement couvre encore l'utilisateur à la date donnée.
 * Si l'utilisateur n'a pas de date individuelle, on retombe sur la date globale.
 */
export function isLaunchGrantActive(
  user: EntitlementUser | null | undefined,
  now: Date = new Date()
): boolean {
  if (!user) return false;
  const until = toDate(user.launchGrantUntil) ?? getDefaultLaunchGrantUntil();
  return until.getTime() > now.getTime();
}

/**
 * Calcule la commission due sur un repas, en centimes.
 * Franchise : commission nulle sur les FRANCHISE_MEALS premiers repas vendus.
 */
export function computeCommissionCents(mealsServed: number | null | undefined): number {
  const served = mealsServed ?? 0;
  return served < FRANCHISE_MEALS ? 0 : COMMISSION_CENTS;
}

/** Applique un décalage en mois sans dépendre de la fin de mois. */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

/**
 * Calcule les droits effectifs d'un utilisateur.
 *
 * Pendant l'offre de lancement, tout le monde bénéficie des droits premium.
 * La vente de repas est ouverte à tous, sans abonnement.
 */
export function getEntitlements(
  user: EntitlementUser | null | undefined,
  now: Date = new Date()
): Entitlements {
  const hasLaunchGrant = isLaunchGrantActive(user, now);
  const isSubscriber = !!user?.subscriptionType && user.subscriptionType !== 'FREE';
  const isPremium = hasLaunchGrant || isSubscriber;
  const launchGrantUntil = toDate(user?.launchGrantUntil) ?? getDefaultLaunchGrantUntil();
  const mealsServed = user?.mealsServed ?? 0;

  return {
    isPremium,
    hasLaunchGrant,
    isSubscriber,
    launchGrantUntil,
    canSellMeals: true,
    mealsPerWeek: isPremium ? 3 : 1,
    reservationsPerWeek: isPremium ? 3 : 1,
    cancellationsPerMonth: isPremium ? 12 : 4,
    radiusKm: isPremium ? 20 : 15,
    canUseAdvancedFilters: isPremium,
    commissionCents: computeCommissionCents(mealsServed),
    franchiseMealsRemaining: Math.max(0, FRANCHISE_MEALS - mealsServed),
    isFounder: !!user?.isFounder,
    founderNumber: user?.founderNumber ?? null,
  };
}

/** Raccourci utilisé dans les services historiques. */
export function isPremiumUser(user: EntitlementUser | null | undefined, now: Date = new Date()): boolean {
  return getEntitlements(user, now).isPremium;
}

/** Raccourci : le droit de publier un repas payant (toujours accordé). */
export function canSellMeals(_user?: EntitlementUser | null): boolean {
  return true;
}
