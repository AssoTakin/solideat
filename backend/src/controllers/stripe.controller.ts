import { Request, Response } from 'express';
import Stripe from 'stripe';
import prisma from '../config/database';
import { SubscriptionType } from '@prisma/client';
import { stripeService } from '../services/stripe.service';
import { notificationService } from '../services/notification.service';
import { emailService } from '../services/email.service';
import { COMMISSION_CENTS, getPaidMealsBeforeBlock, PAID_MEALS_KYC_LIMIT } from '../services/access.service';

const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
if (!stripeWebhookSecret) {
  throw new Error('STRIPE_WEBHOOK_SECRET n\'est pas définie dans les variables d\'environnement');
}

export class StripeController {
  /**
   * POST /webhooks/stripe
   * Gère les webhooks Stripe
   */
  async handleWebhook(req: Request, res: Response): Promise<void> {
    const sig = req.headers['stripe-signature'] as string;

    if (!sig) {
      res.status(400).json({ error: 'Missing stripe-signature header' });
      return;
    }

    let event: Stripe.Event;

    try {
      const { stripe } = await import('../services/stripe.service');
      if (!stripeWebhookSecret) {
        throw new Error('STRIPE_WEBHOOK_SECRET non configuré');
      }
      event = stripe.webhooks.constructEvent(req.body, sig, stripeWebhookSecret);
    } catch (err: any) {
      res.status(400).json({ error: `Webhook Error: ${err.message}` });
      return;
    }

    // Gérer les différents types d'événements
    try {
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
          break;

        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
          break;

        case 'invoice.payment_succeeded':
          await this.handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice);
          break;

        case 'invoice.payment_failed':
          await this.handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
          break;

        case 'payment_intent.succeeded':
          await this.handleMealPaymentSucceeded(event.data.object as Stripe.PaymentIntent);
          break;

        case 'payment_intent.payment_failed':
          await this.handleMealPaymentFailed(event.data.object as Stripe.PaymentIntent);
          break;

        case 'account.updated':
          await this.handleConnectAccountUpdated(event.data.object as Stripe.Account);
          break;

        default:
          // Événement non géré, ignoré
          break;
      }

      res.json({ received: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Gère la création/mise à jour d'une subscription
   */
  private async handleSubscriptionUpdated(subscription: Stripe.Subscription): Promise<void> {
    // NOTE : on ne programme plus d'annulation automatique à la fin de l'essai.
    // L'offre de lancement à 90 jours doit convertir en abonnement payant si le
    // client a fourni un moyen de paiement. L'annulation est gérée explicitement
    // par l'utilisateur via DELETE /subscriptions ou par Stripe en cas d'impayé.

    const customerId = subscription.customer as string;

    // Trouver l'utilisateur par customer ID
    const user = await prisma.user.findUnique({
      where: { stripeCustomerId: customerId },
      select: { id: true, email: true },
    });

    if (!user) {
      return;
    }

    // Déterminer le type d'abonnement depuis le price ID
    const priceId = subscription.items.data[0]?.price.id;
    let subscriptionType: SubscriptionType = SubscriptionType.FREE;

    if (priceId === process.env.STRIPE_PRICE_ID_WEEKLY) {
      subscriptionType = SubscriptionType.PREMIUM_WEEKLY;
    } else if (priceId === process.env.STRIPE_PRICE_ID_MONTHLY) {
      subscriptionType = SubscriptionType.PREMIUM_MONTHLY;
    } else if (priceId === process.env.STRIPE_PRICE_ID_YEARLY) {
      subscriptionType = SubscriptionType.PREMIUM_YEARLY;
    } else {
      return; // Ne pas mettre à jour si le price ID n'est pas reconnu
    }

    // Mettre à jour l'utilisateur
    const subscriptionEnd = stripeService.getSubscriptionEndDate(subscription);
    const periodStart = (subscription as any).current_period_start;
    const subscriptionStart = periodStart ? new Date(periodStart * 1000) : new Date();

    await prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionType,
        subscriptionStart,
        subscriptionEnd,
        stripeSubscriptionId: subscription.id,
        stripeSubscriptionStatus: subscription.status,
        subscriptionCancelAtPeriodEnd: subscription.cancel_at_period_end === true,
      },
    });

    // Si la subscription est active, envoyer une notification
    if (stripeService.isSubscriptionActive(subscription)) {
      await notificationService.createNotification(
        user.id,
        'SYSTEM_MESSAGE',
        'Abonnement mis à jour',
        'Votre abonnement premium a été mis à jour avec succès.',
        '/dashboard'
      );
    }
  }

  /**
   * Gère la suppression d'une subscription
   */
  private async handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
    const customerId = subscription.customer as string;

    // Trouver l'utilisateur par customer ID
    const user = await prisma.user.findUnique({
      where: { stripeCustomerId: customerId },
      select: { id: true, email: true },
    });

    if (!user) {
      return;
    }

    // Rétrograder en membre gratuit
    await prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionType: SubscriptionType.FREE,
        subscriptionStart: null,
        subscriptionEnd: null,
        stripeSubscriptionId: null,
      },
    });

    // Envoyer une notification
    await notificationService.createNotification(
      user.id,
      'SYSTEM_MESSAGE',
      'Abonnement terminé',
      'Votre abonnement premium a été terminé. Vous êtes maintenant membre gratuit.',
      '/subscriptions'
    );

    // Envoyer un email
    emailService.sendSubscriptionExpiredEmail(user.email).catch(() => {
      // Erreur silencieuse
    });
  }

  /**
   * Gère le paiement réussi d'une invoice
   */
  private async handleInvoicePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
    const customerId = invoice.customer as string;

    // Trouver l'utilisateur par customer ID
    const user = await prisma.user.findUnique({
      where: { stripeCustomerId: customerId },
      select: { id: true, email: true },
    });

    if (!user) {
      return;
    }

    // Si c'est un renouvellement (subscription existe)
    const subscriptionId = (invoice as any).subscription;
    if (subscriptionId) {
      const subscription = await stripeService.getSubscription(subscriptionId as string);
      const subscriptionEnd = stripeService.getSubscriptionEndDate(subscription);

      // Mettre à jour la date de fin
      await prisma.user.update({
        where: { id: user.id },
        data: {
          subscriptionEnd,
        },
      });

      // Envoyer une notification
      await notificationService.createNotification(
        user.id,
        'SYSTEM_MESSAGE',
        'Abonnement renouvelé',
        'Votre abonnement premium a été renouvelé avec succès.',
        '/dashboard'
      );
    }
  }

  /**
   * Gère l'échec de paiement d'une invoice
   */
  private async handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
    const customerId = invoice.customer as string;

    // Trouver l'utilisateur par customer ID
    const user = await prisma.user.findUnique({
      where: { stripeCustomerId: customerId },
      select: { id: true, email: true },
    });

    if (!user) {
      return;
    }

    // Envoyer une notification
    await notificationService.createNotification(
      user.id,
      'SYSTEM_MESSAGE',
      'Échec de paiement',
      'Le paiement de votre abonnement premium a échoué. Veuillez mettre à jour votre méthode de paiement.',
      '/dashboard'
    );

    // Envoyer un email
    emailService.sendSubscriptionPaymentFailedEmail(user.email).catch(() => {
      // Erreur silencieuse
    });
  }

  /**
   * Gère le paiement réussi d'un repas premium (payment_intent.succeeded).
   */
  private async handleMealPaymentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const reservationId = paymentIntent.metadata?.reservationId;
    if (!reservationId || paymentIntent.metadata?.type !== 'meal_payment') {
      return;
    }

    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        meal: {
          include: {
            cook: true,
          },
        },
      },
    });

    if (!reservation || reservation.paymentStatus !== 'PENDING') {
      return;
    }

    const { stripeService } = await import('../services/stripe.service');
    const cookAccountId = reservation.meal.cook.stripeConnectedAccountId;
    const isPayoutReady = cookAccountId
      ? await stripeService.isConnectedAccountReady(cookAccountId)
      : false;

    // Montants autoritaires : lus dans les métadonnées du PaymentIntent (source de
    // vérité), avec repli sur les valeurs historiques pour les paiements antérieurs.
    const grossCents = paymentIntent.amount_received || paymentIntent.amount || 500;
    const tipCents = Number(
      paymentIntent.metadata?.tipCents ?? Math.round((reservation.tipAmount || 0) * 100)
    ) || 0;
    const commissionCents = Number(
      paymentIntent.metadata?.commissionCents ?? COMMISSION_CENTS
    ) || 0;
    const stripeFeeCents = Number(paymentIntent.metadata?.stripeFeeCents ?? 0)
      || stripeService.estimateStripeFeeCents(grossCents);
    // Le cuisinier supporte les frais de traitement (comme avant), la commission
    // Solideat est nette, et le pourboire lui revient intégralement.
    const cookNetCents = Math.max(0, grossCents - stripeFeeCents - commissionCents);

    await prisma.$transaction([
      prisma.reservation.update({
        where: { id: reservationId },
        data: {
          paymentStatus: 'PAID',
          stripePaymentIntentId: paymentIntent.id,
          payoutAmount: cookNetCents / 100,
          tipAmount: tipCents / 100,
          payoutReady: isPayoutReady,
          payoutPendingReason: isPayoutReady ? null : 'kyc_incomplete',
        },
      }),
      prisma.transaction.create({
        data: {
          reservationId,
          mealId: reservation.mealId,
          buyerId: reservation.userId,
          cookId: reservation.meal.cookId,
          amount: grossCents / 100,
          platformFee: commissionCents / 100,
          netAmount: cookNetCents / 100,
          tipAmount: tipCents / 100,
          franchiseApplied: commissionCents === 0,
          currency: 'eur',
          stripePaymentIntentId: paymentIntent.id,
          status: 'PAID',
        },
      }),
    ]);

    // Si le compte Connect n'est pas prêt, incrémenter le compteur du cuisinier
    // et envoyer un email de rappel KYC. Après 3 repas vendus sans KYC, bloquer
    // les futures mises en ligne de repas payants.
    if (!isPayoutReady) {
      const updatedUser = await prisma.user.update({
        where: { id: reservation.meal.cookId },
        data: {
          paidMealsSoldBeforePayoutReady: {
            increment: 1,
          },
        },
      });

      const limit = PAID_MEALS_KYC_LIMIT;
      const soldCount = updatedUser.paidMealsSoldBeforePayoutReady;
      const remainingCount = getPaidMealsBeforeBlock(soldCount);
      const shouldBlock = soldCount >= limit;

      if (shouldBlock) {
        await prisma.user.update({
          where: { id: reservation.meal.cookId },
          data: { paidMealsPayoutBlocked: true },
        });
      }

      if (reservation.meal.cook.email) {
        emailService
          .sendCookKycReminderEmail(
            reservation.meal.cook.email,
            reservation.meal.name,
            soldCount,
            remainingCount
          )
          .catch(() => {
            // Erreur silencieuse
          });
      }
    }

    // Notifier le cuisinier que le repas est payé
    await notificationService.createNotification(
      reservation.meal.cookId,
      'SYSTEM_MESSAGE',
      'Paiement reçu',
      `Le paiement pour votre repas "${reservation.meal.name}" a été confirmé (5€).`,
      `/reservations`
    );
  }

  /**
   * Gère l'échec de paiement d'un repas premium.
   */
  private async handleMealPaymentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const reservationId = paymentIntent.metadata?.reservationId;
    if (!reservationId || paymentIntent.metadata?.type !== 'meal_payment') {
      return;
    }

    await prisma.reservation.updateMany({
      where: { id: reservationId, paymentStatus: 'PENDING' },
      data: { paymentStatus: 'FAILED', stripePaymentIntentId: paymentIntent.id },
    });
  }

  /**
   * Met à jour le statut du compte Stripe Connect du cuisinier.
   */
  private async handleConnectAccountUpdated(account: Stripe.Account): Promise<void> {
    // Détermine si l'onboarding est terminé : compte capable de recevoir des transferts.
    // Un compte n'est considéré "prêt" que si la capability transfers est active.
    const onboardingComplete = account.capabilities?.transfers === 'active';

    // Mettre à jour tous les utilisateurs liés à ce compte Connect
    await prisma.user.updateMany({
      where: { stripeConnectedAccountId: account.id },
      data: {
        stripeConnectOnboardingComplete: onboardingComplete,
      },
    });

    // Si le compte est désormais prêt, débloquer le compteur de repas vendus
    // avant finalisation KYC : les reversements vont pouvoir reprendre.
    if (onboardingComplete) {
      await prisma.user.updateMany({
        where: { stripeConnectedAccountId: account.id },
        data: {
          paidMealsPayoutBlocked: false,
          paidMealsSoldBeforePayoutReady: 0,
        },
      });

      // Rattrapage : verser les nets encaissés sur la plateforme pendant que le KYC
      // était incomplet (jusqu'à 3 repas par cuisinier).
      const { releasePendingPayoutsForAccount } = await import('../services/payout.service');
      releasePendingPayoutsForAccount(account.id).catch((error) => {
        console.error('[Stripe] Rattrapage des reversements impossible:', error.message);
      });
    }
  }
}

export const stripeController = new StripeController();