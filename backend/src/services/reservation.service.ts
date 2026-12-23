import { MealStatus, NotificationType } from '@prisma/client';
import prisma from '../config/database';
import { quotaService } from './quota.service';
import { sanctionService } from './sanction.service';
import { bonusDonorService } from './bonus-donor.service';
import { notificationService } from './notification.service';
import { pushNotificationService } from './push-notification.service';
import { computeCommissionCents, isPremiumUser, MAX_TIP_CENTS } from './access.service';

export class ReservationService {
  /**
   * Crée une réservation
   */
  async createReservation(userId: string, mealId: string, useBonusDonor?: boolean): Promise<any> {
    // Vérifier que le repas existe et est disponible
    const meal = await prisma.meal.findUnique({
      where: { id: mealId },
      include: {
        cook: {
          select: {
            id: true,
            email: true,
            username: true,
          },
        },
        reservation: true,
      },
    });

    if (!meal) {
      throw new Error('Repas non trouvé');
    }

    if (meal.status !== MealStatus.AVAILABLE) {
      throw new Error("Ce repas n'est plus disponible");
    }

    if (meal.reservation) {
      throw new Error('Ce repas est déjà réservé');
    }

    // Vérifier que la date d'expiration n'est pas atteinte
    if (new Date(meal.expirationDate) < new Date()) {
      throw new Error('Ce repas a expiré');
    }

    // Vérifier que l'utilisateur ne réserve pas son propre repas
    if (meal.cookId === userId) {
      throw new Error('Vous ne pouvez pas réserver votre propre repas');
    }

    // Vérifier si les réservations sont bloquées (sanction)
    const isReservationBlocked = await sanctionService.isReservationBlocked(userId);
    if (isReservationBlocked) {
      throw new Error(
        "Vos réservations sont temporairement bloquées suite à une sanction. Consultez vos messages système pour plus d'informations."
      );
    }

    // Vérifier les quotas hebdomadaires
    const weeklyQuota = await quotaService.checkWeeklyReservationQuota(userId);
    if (!weeklyQuota.allowed && !useBonusDonor) {
      throw new Error(weeklyQuota.message || 'Quota hebdomadaire atteint');
    }

    // Vérifier et utiliser un bonus donateur si demandé (US-028)
    let bonusDonorId: string | null = null;
    if (useBonusDonor) {
      // Récupérer un bonus disponible
      const availableBonuses = await bonusDonorService.getAvailableBonuses(userId);
      if (availableBonuses.length === 0) {
        throw new Error('Aucun bonus donateur disponible');
      }

      // Utiliser le premier bonus disponible
      const bonusToUse = availableBonuses[0];
      await bonusDonorService.useBonusDonor(userId, bonusToUse.id);
      bonusDonorId = bonusToUse.id;
    }

    // Pour un repas payant, la réservation est créée mais reste en attente de paiement
    const paymentStatus = meal.price && meal.price > 0 ? 'PENDING' : 'PAID';

    // Créer la réservation
    const reservation = await prisma.reservation.create({
      data: {
        mealId,
        userId,
        usedBonusDonor: useBonusDonor || false,
        bonusDonorId,
        paymentStatus,
      },
      include: {
        meal: {
          include: {
            cook: {
              select: {
                id: true,
                username: true,
                email: true,
                profilePhoto: true,
                globalRating: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    });

    // Mettre à jour le statut du repas
    await prisma.meal.update({
      where: { id: mealId },
      data: { status: MealStatus.RESERVED },
    });

    // Envoyer les notifications (en arrière-plan)
    notificationService
      .sendNotification(
        meal.cookId,
        NotificationType.MEAL_RESERVED,
        'Nouvelle réservation',
        `Un utilisateur a réservé votre repas "${meal.name}"`,
        `/reservations`,
        true
      )
      .catch(() => {
        // Erreur silencieuse
      });

    // Notification push nouvelle réservation (US-038)
    pushNotificationService
      .sendReservationNotification(meal.cookId, reservation)
      .catch(() => {
        // Erreur silencieuse
      });

    // Incrémenter le compteur de repas reçus
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { subscriptionType: true, launchGrantUntil: true },
    });

    const updateData: any = {
      mealsReceived: {
        increment: 1,
      },
    };

    // Si le repas était dans "Sauvez-les", incrémenter mealsSaved (premium uniquement)
    if (meal.inSaveThem && isPremiumUser(user)) {
      updateData.mealsSaved = {
        increment: 1,
      };
    }

    await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    return reservation;
  }

  /**
   * Annule une réservation
   */
  async cancelReservation(reservationId: string, userId: string, reason: string): Promise<void> {
    // Vérifier que la réservation existe et appartient à l'utilisateur
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        meal: {
          include: {
            cook: {
              select: {
                id: true,
                email: true,
                username: true,
              },
            },
          },
        },
      },
    });

    if (!reservation) {
      throw new Error("Réservation non trouvée");
    }

    if (reservation.userId !== userId) {
      throw new Error("Vous n'êtes pas autorisé à annuler cette réservation");
    }

    if (reservation.cancelledAt) {
      throw new Error('Cette réservation est déjà annulée');
    }

    // Vérifier si les annulations sont bloquées (sanction)
    const isCancellationBlocked = await sanctionService.isCancellationBlocked(userId);
    if (isCancellationBlocked) {
      throw new Error(
        "Vos annulations sont temporairement bloquées suite à une sanction. Consultez vos messages système pour plus d'informations."
      );
    }

    // Vérifier le délai (7h avant l'heure de récupération)
    const pickupTimeStart = new Date(reservation.meal.pickupTimeStart);
    const now = new Date();
    const hoursUntilPickup = (pickupTimeStart.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (hoursUntilPickup < 7) {
      throw new Error("L'annulation n'est plus possible (moins de 7h avant la récupération)");
    }

    // Vérifier les quotas d'annulation
    const weeklyQuota = await quotaService.checkWeeklyCancellationQuota(userId);
    if (!weeklyQuota.allowed) {
      throw new Error(weeklyQuota.message || "Quota d'annulation hebdomadaire atteint");
    }

    const monthlyQuota = await quotaService.checkMonthlyCancellationQuota(userId);
    if (!monthlyQuota.allowed) {
      throw new Error(monthlyQuota.message || "Plafond mensuel d'annulations atteint");
    }

    // Annuler la réservation
    await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        cancelledAt: new Date(),
        cancellationReason: reason,
      },
    });

    // Remettre le repas en disponible
    const expirationDate = new Date(reservation.meal.expirationDate);
    const timeRemaining = expirationDate.getTime() - now.getTime();

    if (timeRemaining > 0) {
      // Ajouter dans "Sauvez-les" si temps restant > 0
      await prisma.meal.update({
        where: { id: reservation.mealId },
        data: {
          status: MealStatus.AVAILABLE,
          inSaveThem: true,
        },
      });
    } else {
      await prisma.meal.update({
        where: { id: reservation.mealId },
        data: {
          status: MealStatus.AVAILABLE,
        },
      });
    }

    // Envoyer notification au cuisinier
    notificationService
      .sendNotification(
        reservation.meal.cookId,
        NotificationType.MEAL_CANCELLED,
        'Réservation annulée',
        `La réservation pour votre repas "${reservation.meal.name}" a été annulée.`,
        `/meals/${reservation.mealId}`,
        true
      )
      .catch(() => {
        // Erreur silencieuse
      });
  }

  /**
   * Récupère les réservations d'un utilisateur
   */
  async getUserReservations(userId: string, filters?: { status?: string }): Promise<any[]> {
    const where: any = {
      userId,
    };

    if (filters?.status) {
      where.meal = {
        status: filters.status,
      };
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        meal: {
          include: {
            cook: {
              select: {
                id: true,
                username: true,
                profilePhoto: true,
                globalRating: true,
                addressCity: true,
              },
            },
          },
        },
      },
      orderBy: {
        reservedAt: 'desc',
      },
    });

    return reservations;
  }

  /**
   * Marque un repas comme récupéré
   */
  async markAsPickedUp(reservationId: string, cookId: string): Promise<void> {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        meal: true,
      },
    });

    if (!reservation) {
      throw new Error("Réservation non trouvée");
    }

    if (reservation.meal.cookId !== cookId) {
      throw new Error("Vous n'êtes pas autorisé à marquer ce repas comme récupéré");
    }

    if (reservation.pickedUpAt) {
      throw new Error('Ce repas a déjà été marqué comme récupéré');
    }

    if (reservation.cancelledAt) {
      throw new Error('Cette réservation est annulée');
    }

    await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        pickedUpAt: new Date(),
      },
    });

    await prisma.meal.update({
      where: { id: reservation.mealId },
      data: {
        status: MealStatus.SERVED,
      },
    });

    // Si le repas était payant, déclencher le reversement automatique
    if (reservation.paymentStatus === 'PAID' && reservation.meal.price && reservation.meal.price > 0) {
      this.payoutAfterPickup(reservationId, cookId).catch((err) => {
        console.error('Erreur reversement automatique:', err);
      });
    }

    // Notifier le mangeur qu'il peut maintenant noter
    notificationService
      .sendNotification(
        reservation.userId,
        NotificationType.SYSTEM_MESSAGE,
        'Repas récupéré',
        `Vous avez récupéré le repas "${reservation.meal.name}". N'oubliez pas de laisser un avis !`,
        `/meals/${reservation.mealId}/review`,
        true
      )
      .catch(() => {
        // Erreur silencieuse
      });
  }

  /**
   * Signale un repas non récupéré
   */
  async reportNotPickedUp(reservationId: string, cookId: string): Promise<void> {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        meal: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
          },
        },
      },
    });

    if (!reservation) {
      throw new Error("Réservation non trouvée");
    }

    if (reservation.meal.cookId !== cookId) {
      throw new Error("Vous n'êtes pas autorisé à signaler ce repas");
    }

    if (reservation.pickedUpAt) {
      throw new Error('Ce repas a déjà été récupéré');
    }

    if (reservation.cancelledAt) {
      throw new Error('Cette réservation est annulée');
    }

    // Vérifier le délai (24h après fin de plage horaire)
    const pickupTimeEnd = new Date(reservation.meal.pickupTimeEnd);
    const now = new Date();
    const hoursSincePickupEnd = (now.getTime() - pickupTimeEnd.getTime()) / (1000 * 60 * 60);

    if (hoursSincePickupEnd < 0) {
      throw new Error("Le repas n'a pas encore atteint l'heure de fin de récupération");
    }

    if (hoursSincePickupEnd > 24) {
      throw new Error(
        "Le signalement n'est plus possible (plus de 24h après la fin de récupération)"
      );
    }

    // Vérifier le temps restant avant expiration
    const expirationDate = new Date(reservation.meal.expirationDate);
    const timeRemaining = expirationDate.getTime() - now.getTime();

    if (timeRemaining > 0) {
      // Remettre dans "Sauvez-les"
      await prisma.meal.update({
        where: { id: reservation.mealId },
        data: {
          status: MealStatus.AVAILABLE,
          inSaveThem: true,
        },
      });
    } else {
      await prisma.meal.update({
        where: { id: reservation.mealId },
        data: {
          status: MealStatus.EXPIRED,
        },
      });
    }

    // Marquer la réservation comme annulée / non récupérée
    await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        cancelledAt: new Date(),
        cancellationReason: 'Repas non récupéré par le mangeur',
      },
    });

    // Envoyer notification
    notificationService
      .sendNotification(
        reservation.userId,
        NotificationType.SANCTION_APPLIED,
        'Repas non récupéré',
        `Le cuisinier a signalé que vous n'avez pas récupéré le repas "${reservation.meal.name}".`,
        `/reservations`,
        true
      )
      .catch(() => {
        // Erreur silencieuse
      });
  }

  /**
   * Initie le paiement Stripe pour une réservation de repas premium.
   * Retourne le clientSecret du PaymentIntent.
   */
  async initiatePayment(
    reservationId: string,
    userId: string,
    tipCents = 0
  ): Promise<{ clientSecret: string; paymentIntentId: string; tipCents: number; commissionCents: number }> {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        meal: {
          include: {
            cook: {
              select: {
                id: true,
                email: true,
                stripeCustomerId: true,
                stripeConnectedAccountId: true,
                mealsServed: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            stripeCustomerId: true,
          },
        },
      },
    });

    if (!reservation) {
      throw new Error("Réservation non trouvée");
    }

    if (reservation.userId !== userId) {
      throw new Error("Vous n'êtes pas autorisé à payer cette réservation");
    }

    if (!reservation.meal.price || reservation.meal.price <= 0) {
      throw new Error("Cette réservation ne nécessite pas de paiement");
    }

    if (reservation.paymentStatus !== 'PENDING') {
      throw new Error(`Cette réservation a déjà été payée ou a échoué (${reservation.paymentStatus})`);
    }

    if (!reservation.meal.cook.stripeConnectedAccountId) {
      throw new Error("Le cuisinier n'a pas configuré son compte de reversement");
    }

    // Créer/récupérer le customer Stripe de l'acheteur
    const { stripeService } = await import('./stripe.service');
    const buyerCustomerId = await stripeService.getOrCreateCustomer(
      reservation.userId,
      reservation.user.email || ''
    );

    // Franchise de lancement : commission nulle sur les 10 premiers repas du cuisinier.
    const commissionCents = computeCommissionCents(reservation.meal.cook.mealsServed);
    const safeTipCents = Math.max(0, Math.min(Math.round(tipCents), MAX_TIP_CENTS));

    const paymentIntent = await stripeService.createMealPaymentIntent(
      buyerCustomerId,
      reservation.meal.cook.stripeConnectedAccountId,
      reservation.id,
      Math.round((reservation.meal.price || 5) * 100),
      { tipCents: safeTipCents, commissionCents }
    );

    await prisma.reservation.update({
      where: { id: reservationId },
      data: {
        stripePaymentIntentId: paymentIntent.id,
        tipAmount: safeTipCents / 100,
      },
    });

    if (!paymentIntent.client_secret) {
      throw new Error("Impossible de créer le paiement Stripe");
    }

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      tipCents: safeTipCents,
      commissionCents,
    };
  }

  /**
   * Reversement au cuisinier après récupération du repas.
   *
   * Le montant n'est plus codé en dur (4 €) : on verse exactement le net enregistré
   * sur la réservation au paiement (`payoutAmount`, pourboire inclus, commission et
   * frais Stripe déduits). Rien n'est versé pour un destination charge, où l'argent
   * est déjà parti au moment du paiement.
   */
  async payoutAfterPickup(reservationId: string, cookId: string): Promise<void> {
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        meal: {
          include: {
            cook: true,
          },
        },
        transaction: true,
      },
    });

    if (!reservation) {
      throw new Error('Réservation non trouvée');
    }

    if (reservation.meal.cookId !== cookId) {
      throw new Error("Vous n'êtes pas autorisé à déclencher ce reversement");
    }

    if (!reservation.pickedUpAt) {
      throw new Error('Le repas doit être marqué comme récupéré avant le reversement');
    }

    if (reservation.paymentStatus !== 'PAID' && reservation.paymentStatus !== 'PAYOUT_DONE') {
      throw new Error("Le paiement de la réservation n'est pas confirmé");
    }

    const { releasePayoutForReservation } = await import('./payout.service');
    const outcome = await releasePayoutForReservation(reservationId);

    const netAmountCents = Math.round((reservation.payoutAmount ?? 0) * 100);
    const formatted = (netAmountCents / 100).toFixed(2).replace('.', ',');

    // Compte pas encore capable de recevoir des transferts : les fonds restent sur
    // la plateforme et seront versés automatiquement dès la fin du KYC.
    if (outcome === 'pending_kyc' || outcome === 'failed') {
      await prisma.reservation.update({
        where: { id: reservationId },
        data: { payoutPendingReason: 'kyc_incomplete' },
      });

      notificationService
        .sendNotification(
          cookId,
          'SYSTEM_MESSAGE',
          'Reversement en attente',
          `Votre reversement de ${formatted}€ pour « ${reservation.meal.name} » est en attente : finalisez votre compte vendeur (KYC) pour le recevoir.`,
          '/dashboard',
          true
        )
        .catch(() => {
          // Erreur silencieuse
        });
      return;
    }

    notificationService
      .sendNotification(
        cookId,
        'SYSTEM_MESSAGE',
        'Reversement effectué',
        `Vous avez reçu ${formatted}€ pour le repas "${reservation.meal.name}".`,
        `/dashboard`,
        true
      )
      .catch(() => {
        // Erreur silencieuse
      });
  }


}
export const reservationService = new ReservationService();