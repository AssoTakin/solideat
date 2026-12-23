/**
 * Service de l'offre de lancement 2027 (variante C).
 *
 * - Attribue le badge « Membre Fondateur » aux premiers comptes (cohorte plafonnée).
 * - Prolonge la gratuité premium de 6 mois aux membres ayant publié au moins
 *   un repas dans les 60 jours suivant leur inscription.
 *
 * Voir docs/pm/OFFRE_LANCEMENT_2027.md §2 (variante C).
 */

import prisma from '../config/database';
import { addMonths, LAUNCH_GRANT_MONTHS, LAUNCH_GRANT_EXTENSION_MONTHS } from './access.service';

/** Taille de la cohorte fondatrice. */
export const FOUNDER_COHORT_SIZE = Number(process.env.FOUNDER_COHORT_SIZE ?? 100);

/** Fenêtre d'activation : un repas publié dans les 60 jours suivant l'inscription. */
export const FOUNDER_ACTIVATION_DAYS = 60;

/**
 * Attribue un rang de Membre Fondateur à un utilisateur si la cohorte n'est pas pleine.
 * Idempotent : ne fait rien si l'utilisateur est déjà fondateur.
 * Tolérant aux collisions de rang (l'index unique protège la base).
 */
export async function tryAssignFounder(userId: string): Promise<{ isFounder: boolean; founderNumber: number | null }> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isFounder: true, founderNumber: true },
    });

    if (!user) return { isFounder: false, founderNumber: null };
    if (user.isFounder) return { isFounder: true, founderNumber: user.founderNumber };

    const foundersCount = await prisma.user.count({ where: { isFounder: true } });
    if (foundersCount >= FOUNDER_COHORT_SIZE) {
      return { isFounder: false, founderNumber: null };
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isFounder: true, founderNumber: foundersCount + 1 },
      select: { isFounder: true, founderNumber: true },
    });

    return { isFounder: updated.isFounder, founderNumber: updated.founderNumber };
  } catch {
    // Collision de rang ou compte déjà traité : on n'échoue jamais l'inscription.
    return { isFounder: false, founderNumber: null };
  }
}

/**
 * Date de fin de gratuité premium à l'inscription : 6 mois.
 */
export function initialLaunchGrantUntil(from: Date = new Date()): Date {
  return addMonths(from, LAUNCH_GRANT_MONTHS);
}

/**
 * Prolonge la gratuité (+6 mois, une seule fois) aux membres éligibles.
 * Éligibilité : au moins un repas publié dans les 60 jours suivant l'inscription.
 * Retourne le nombre de comptes prolongés.
 */
export async function extendEligibleLaunchGrants(now: Date = new Date()): Promise<number> {
  const candidates = await prisma.user.findMany({
    where: {
      launchGrantExtended: false,
      createdAt: { lte: new Date(now.getTime() - FOUNDER_ACTIVATION_DAYS * 24 * 60 * 60 * 1000) },
    },
    select: {
      id: true,
      createdAt: true,
      launchGrantUntil: true,
      _count: { select: { meals: true } },
    },
    take: 500,
  });

  let extended = 0;

  for (const candidate of candidates) {
    const deadline = new Date(
      candidate.createdAt.getTime() + FOUNDER_ACTIVATION_DAYS * 24 * 60 * 60 * 1000
    );

    // Au moins un repas publié (créé) dans la fenêtre de 60 jours
    const publishedInWindow = await prisma.meal.count({
      where: {
        cookId: candidate.id,
        createdAt: { lte: deadline },
      },
    });

    if (publishedInWindow === 0) continue;

    const base = candidate.launchGrantUntil ?? now;
    await prisma.user.update({
      where: { id: candidate.id },
      data: {
        launchGrantUntil: addMonths(base, LAUNCH_GRANT_EXTENSION_MONTHS),
        launchGrantExtended: true,
      },
    });
    extended += 1;
  }

  return extended;
}
