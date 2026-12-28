import prisma from '../config/database';
import { emailService } from './email.service';
import { notificationService } from './notification.service';
import { stripeService } from './stripe.service';
import { PAID_MEALS_KYC_LIMIT } from './access.service';

/**
 * Relances KYC planifiées (compte Connect créé, onboarding jamais terminé).
 *
 * Pourquoi ce service existe : `stripe.controller.ts` envoie un e-mail de rappel
 * à chaque vente sans KYC finalisé. Un cuisinier qui crée son compte Connect puis
 * abandonne l'onboarding *avant sa première vente* ne recevait donc jamais rien —
 * cas majoritaire au lancement. Ces relances comblent ce trou, à J+3 puis J+7.
 *
 * Ce service n'envoie jamais de relance :
 *  - à un cuisinier dont le compte est déjà prêt (on resynchronise la base) ;
 *  - quand l'état Stripe est inconnu (API indisponible) ;
 *  - au-delà du palier 2, ni deux fois pour le même palier (`kycReminderStage`) ;
 *  - à un compte de plus de `KYC_NUDGE_MAX_AGE_DAYS` jours : abandonné.
 */

export const KYC_NUDGE_FIRST_DELAY_DAYS = 3;
export const KYC_NUDGE_LAST_DELAY_DAYS = 7;
/**
 * Au-delà de ce délai, le compte est considéré comme abandonné : relancer
 * n'apporte plus de conversion et abîme la réputation d'expéditeur (adresses
 * mortes, bounces). Les comptes concernés sont comptés en `skipped`.
 */
export const KYC_NUDGE_MAX_AGE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 200;

export interface KycRemindersResult {
  /** Relances effectivement envoyées. */
  sent: number;
  /** Comptes finalement prêts : statut corrigé en base, aucune relance. */
  resynced: number;
  /** Comptes examinés et laissés tels quels (pas encore l'heure, Stripe indisponible). */
  skipped: number;
}

/**
 * Palier de relance dû pour un compte créé il y a `ageDays` jours, sachant le
 * palier déjà envoyé. Retourne 0 si aucune relance n'est due.
 */
export function getDueReminderStage(ageDays: number, currentStage: number): 0 | 1 | 2 {
  if (ageDays > KYC_NUDGE_MAX_AGE_DAYS) return 0;
  const due: 0 | 1 | 2 =
    ageDays >= KYC_NUDGE_LAST_DELAY_DAYS ? 2 : ageDays >= KYC_NUDGE_FIRST_DELAY_DAYS ? 1 : 0;
  return due > currentStage ? due : 0;
}

/**
 * Passe en revue les cuisiniers dont le compte Connect n'est pas prêt et envoie
 * la relance due (J+3 puis J+7). À appeler par un job quotidien.
 */
export async function sendPendingKycReminders(now: Date = new Date()): Promise<KycRemindersResult> {
  const result: KycRemindersResult = { sent: 0, resynced: 0, skipped: 0 };

  const candidates = await prisma.user.findMany({
    where: {
      stripeConnectedAccountId: { not: null },
      stripeConnectOnboardingComplete: false,
      // Dès la première vente, l'e-mail post-achat prend le relais : pas de doublon.
      paidMealsSoldBeforePayoutReady: 0,
      kycReminderStage: { lt: 2 },
      // Filtre grossier pour limiter la requête ; la date de référence exacte est
      // recalculée compte par compte ci-dessous.
      createdAt: { lte: new Date(now.getTime() - KYC_NUDGE_FIRST_DELAY_DAYS * DAY_MS) },
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      stripeConnectedAccountId: true,
      stripeConnectAccountCreatedAt: true,
      kycReminderStage: true,
      createdAt: true,
    },
    take: BATCH_SIZE,
    orderBy: { createdAt: 'asc' },
  });

  for (const user of candidates) {
    const accountId = user.stripeConnectedAccountId;
    if (!accountId || !user.email) {
      result.skipped += 1;
      continue;
    }

    // Vérifier l'état réel avant toute décision : le webhook `account.updated` a
    // pu être manqué. `null` = Stripe injoignable → on ne touche à rien.
    const readiness = await stripeService.getConnectedAccountReadiness(accountId);
    if (readiness === null) {
      result.skipped += 1;
      continue;
    }
    if (readiness === true) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          stripeConnectOnboardingComplete: true,
          paidMealsPayoutBlocked: false,
          paidMealsSoldBeforePayoutReady: 0,
          kycReminderStage: 0,
        },
      });
      result.resynced += 1;
      continue;
    }

    // Ancre = création du compte Connect ; repli sur l'inscription pour les
    // comptes créés avant l'introduction de la colonne.
    const anchor = user.stripeConnectAccountCreatedAt ?? user.createdAt;
    const ageDays = (now.getTime() - anchor.getTime()) / DAY_MS;
    const stage = getDueReminderStage(ageDays, user.kycReminderStage);
    if (stage === 0) {
      result.skipped += 1;
      continue;
    }

    try {
      await emailService.sendCookKycNudgeEmail(user.email, user.firstName, stage);
    } catch {
      // E-mail non parti : on ne marque pas le palier, la relance repartira demain.
      result.skipped += 1;
      continue;
    }

    await notificationService.createNotification(
      user.id,
      'SYSTEM_MESSAGE',
      stage === 2 ? 'Dernier rappel : vérification vendeur incomplète' : 'Finalisez votre vérification vendeur',
      stage === 2
        ? `Sans vérification Stripe, vos reversements restent bloqués et vous ne pouvez plus vendre de repas payants au-delà de ${PAID_MEALS_KYC_LIMIT}.`
        : `Vos repas sont vendables, mais vous ne serez pas reversé avant la validation de votre compte. Il reste quelques minutes d'inscription.`,
      '/connect-vendeur'
    );

    await prisma.user.update({
      where: { id: user.id },
      data: { kycReminderStage: stage },
    });

    result.sent += 1;
  }

  return result;
}
